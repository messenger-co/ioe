import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { launch } from './browser.js';
import { ioeCall, loginState, submitLogin, whereAmI } from './page.js';

const ROUND_URL = 'https://ioe.vn/hoc-sinh/tu-luyen';
const LOGIN_URL = 'https://ioe.vn/sso/login?returnUrl=%2Fhoc-sinh%2Ftu-luyen';
const PROBE = 'ioe-service/v3/TuLuyen/getlistGameAndResultMax';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isLoginReply = (url) => url.startsWith('https://identity.go.vn/') && new URL(url).pathname.endsWith('/auth/login');

export class NeedsPassword extends Error {
  // `rejected`: IOE said no to this password, so a saved copy of it is useless.
  constructor(message, { rejected = false } = {}) {
    super(message);
    this.rejected = rejected;
  }
}

export class Cancelled extends Error {
  constructor() {
    super('stopped');
  }
}

export const profileDirFor = (dataDir, username) =>
  join(dataDir, 'profiles', createHash('sha256').update(username.trim().toLowerCase()).digest('hex').slice(0, 12));

// One IOE account. Its hidden browser holds the sign-in; every IOE request goes out from
// that page, so it looks to the api like the website's own. The password is only held in memory.
export class Account {
  #password = '';

  #auth = null;

  #headers = {};

  #verdict = null; // what IOE's sign-in endpoint last answered

  #cancelled = false;

  page = null;

  constructor(username, { dataDir, onStep = () => {}, open = launch, visible = () => false, timing = {} }) {
    this.username = username;
    this.profileDir = profileDirFor(dataDir, username);
    this.onStep = onStep;
    this.openBrowser = open;
    this.visible = visible;
    this.timing = { timeout: 90_000, userTimeout: 5 * 60_000, promptAfter: 20_000, every: 800, ...timing };
  }

  get hasPassword() {
    return Boolean(this.#password);
  }

  setPassword(password) {
    this.#password = password;
  }

  // Stops whatever is being waited for, until `resume`.
  async cancel() {
    this.#cancelled = true;
    await this.page?.close().catch(() => {});
  }

  resume() {
    this.#cancelled = false;
  }

  #checkCancelled() {
    if (this.#cancelled) throw new Cancelled();
  }

  async #ensureBrowser() {
    this.#checkCancelled();
    if (this.page?.alive) return;
    this.#auth = null;
    this.onStep('browser');
    this.page = await this.openBrowser(this.profileDir, { visible: this.visible() });
    if (this.#cancelled) await this.page.close();
    this.#checkCancelled();
    // The token is read from the site's own requests to its api.
    await this.page.watchRequests((url, postData, sent) => {
      if (!postData || !url.startsWith('https://api-edu.go.vn/') || url.includes('/v2/game/')) return;
      try {
        const body = JSON.parse(postData);
        if (!body.token || !body.serviceCode) return;
        this.#auth = body;
        const device = Object.entries(sent ?? {}).filter(([name]) => name.toLowerCase().startsWith('x-device'));
        if (device.length) this.#headers = Object.fromEntries(device);
      } catch {
        // not a json request
      }
    });
    // Only the result code and message are kept, not the tokens a good reply carries.
    await this.page.watchReplies(isLoginReply, (status, text) => {
      let reply = {};
      try {
        reply = JSON.parse(text);
      } catch {
        // an error page: the status says enough
      }
      this.#verdict = reply.code === 0 ? { ok: true } : { ok: false, message: reply.message || `ioe answered ${status}` };
    });
  }

  async connect() {
    this.#checkCancelled();
    if (this.page?.alive && this.#auth) return;
    await this.#ensureBrowser();
    this.#auth = null;
    this.onStep('ioe');
    try {
      await this.page.goto(LOGIN_URL);
      await this.#waitForSession();
    } catch (error) {
      this.#checkCancelled(); // closing the browser to stop looks like any other failure
      throw error;
    }
  }

  async #waitForSession() {
    const { timeout, userTimeout, promptAfter, every } = this.timing;
    let deadline = Date.now() + timeout;
    let submittedAt = 0;
    let askedUser = false;
    let elsewhereSince = 0;
    let lastError = '';

    // Phone checks and similar prompts need a person: show the window and wait longer.
    const askUser = async () => {
      if (askedUser) return;
      askedUser = true;
      deadline = Date.now() + userTimeout;
      this.onStep('user');
      await this.page.reveal().catch(() => {});
    };
    const refuse = (message) => {
      this.#password = '';
      throw new NeedsPassword(message, { rejected: true });
    };

    while (Date.now() < deadline) {
      await sleep(every);
      this.#checkCancelled();
      if (!this.page.alive) throw new Error('the browser closed during sign-in');
      let login;
      let where;
      try {
        login = await this.page.run(loginState);
        where = await this.page.run(whereAmI);
      } catch {
        continue; // between two pages
      }
      const waitedLong = submittedAt && Date.now() - submittedAt > promptAfter;

      if (login.hasForm) {
        if (!submittedAt) {
          if (!this.#password) throw new NeedsPassword('type the password to sign in');
          this.onStep('typing');
          await this.page.type('[data-testid="username-input"]', this.username);
          await this.page.type('[data-testid="password-input"]', this.#password);
          this.#verdict = null;
          if (!(await this.page.run(submitLogin))) throw new Error('the sign-in button is missing, ioe changed its page');
          submittedAt = Date.now();
          this.onStep('waiting');
        } else if (this.#verdict && !this.#verdict.ok) {
          refuse(this.#verdict.message);
        } else if (login.error) {
          refuse(login.error);
        } else if (waitedLong) {
          await askUser();
        }
        continue;
      }

      if (this.#auth) {
        try {
          const reply = await this.page.run(ioeCall, PROBE, this.#auth, this.#headers);
          if (reply.data?.roundInfoRes) return;
          lastError = reply.message;
        } catch (error) {
          lastError = error.message;
        }
      }

      if (!where.elsewhere) elsewhereSince = 0;
      else if (!elsewhereSince) elsewhereSince = Date.now();
      else if (Date.now() - elsewhereSince > 6000) {
        await this.page.goto(ROUND_URL);
        elsewhereSince = 0;
      }

      if (waitedLong && login.host === 'edu.go.vn') await askUser();
    }
    throw new Error(`sign-in took too long${lastError ? `: ${lastError}` : ''}`);
  }

  // `body` may be a function of the current sign-in, so a retry uses the new token.
  async call(path, body, { renew = true } = {}) {
    const send = async () => {
      await this.connect();
      const payload = typeof body === 'function' ? body(this.#auth) : body;
      return this.page.run(ioeCall, path, payload, this.#headers);
    };
    let reply;
    try {
      reply = await send();
    } catch (error) {
      this.#checkCancelled();
      if (this.page?.alive) throw error;
      reply = await send(); // the browser was closed: open it again once
    }
    if (renew && (reply.expired || reply.status === 401)) {
      this.#auth = null;
      reply = await send();
    }
    return reply;
  }

  async close() {
    this.#auth = null;
    await this.page?.close();
    this.page = null;
  }
}
