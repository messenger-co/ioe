import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { launch } from './browser.js';
import { buildDashboard } from './dashboard.js';
import { ioeCall, loginState, scanRound, submitLogin } from './page.js';

export const ROUND_URL = 'https://ioe.vn/hoc-sinh/tu-luyen';
const LOGIN_URL = 'https://ioe.vn/sso/login?returnUrl=%2Fhoc-sinh%2Ftu-luyen';

const API = {
  games: 'ioe-service/v3/TuLuyen/getlistGameAndResultMax',
  schedule: 'ioe-service/v3/TuLuyen/getTuLuyenOpenSchedule',
  history: 'ioe-service/v2/report/tuluyen/personal/achievements',
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class NeedsPassword extends Error {}

export const profileDirFor = (dataDir, username) =>
  join(dataDir, 'profiles', createHash('sha256').update(username.trim().toLowerCase()).digest('hex').slice(0, 12));

// One IOE account and the browser window that stays signed in for it. The password is
// only ever held in memory, to sign back in if IOE drops the session.
export class Account {
  #password = '';

  #auth = null;

  page = null;

  dashboard = null;

  constructor(username, { dataDir, onStep = () => {}, open = launch }) {
    this.username = username;
    this.profileDir = profileDirFor(dataDir, username);
    this.onStep = onStep;
    this.openBrowser = open;
  }

  get signedIn() {
    return Boolean(this.page?.alive && this.dashboard);
  }

  async #ensureBrowser() {
    if (this.page?.alive) return;
    this.#auth = null;
    this.onStep('browser');
    this.page = await this.openBrowser(this.profileDir);
    // The token is read from the site's own requests to its api.
    await this.page.watchRequests((url, postData) => {
      // The game pages carry their own token, which the dashboard calls must not use.
      if (!postData || !url.startsWith('https://api-edu.go.vn/') || url.includes('/v2/game/')) return;
      try {
        const body = JSON.parse(postData);
        if (body.token && body.serviceCode) this.#auth = body;
      } catch {
        // not a json request
      }
    });
  }

  async #call(path) {
    const reply = await this.page.run(ioeCall, path, this.#auth);
    if (reply.expired || reply.code !== 0 || !reply.data) {
      throw new Error(reply.message || `ioe api answered ${reply.status}`);
    }
    return reply.data;
  }

  async signIn(password) {
    if (password) this.#password = password;
    await this.#ensureBrowser();
    await this.page.show('normal').catch(() => {});
    this.#auth = null;
    this.onStep('ioe');
    await this.page.goto(LOGIN_URL);
    await this.#waitForSession();
    await this.update();
    await this.page.show('minimized').catch(() => {});
  }

  async #waitForSession({ timeout = 90_000, userTimeout = 5 * 60_000, every = 800 } = {}) {
    const started = Date.now();
    let deadline = started + timeout;
    let submitted = false;
    let askedUser = false;
    let elsewhereSince = 0;
    let lastError = '';

    while (Date.now() < deadline) {
      await sleep(every);
      if (!this.page.alive) throw new Error('the browser window was closed');
      let login;
      let scan;
      try {
        login = await this.page.run(loginState);
        scan = await this.page.run(scanRound);
      } catch {
        continue; // between two pages
      }

      if (login.hasForm) {
        if (!submitted) {
          if (!this.#password) throw new NeedsPassword('type your password to sign in');
          this.onStep('typing');
          await this.page.type('[data-testid="username-input"]', this.username);
          await this.page.type('[data-testid="password-input"]', this.#password);
          if (!(await this.page.run(submitLogin))) throw new Error('the sign-in button is missing, ioe changed its page');
          submitted = true;
          this.onStep('waiting');
        } else if (login.error) {
          this.#password = '';
          throw new NeedsPassword(login.error);
        }
        continue;
      }

      if (this.#auth) {
        try {
          if ((await this.#call(API.games)).roundInfoRes) return;
        } catch (error) {
          lastError = error.message;
        }
      }

      if (!scan.elsewhere) elsewhereSince = 0;
      else if (!elsewhereSince) elsewhereSince = Date.now();
      else if (Date.now() - elsewhereSince > 6000) {
        await this.page.goto(ROUND_URL);
        elsewhereSince = 0;
      }

      // Phone checks and similar prompts need a person.
      if (!askedUser && submitted && login.host === 'edu.go.vn' && Date.now() - started > 20_000) {
        askedUser = true;
        deadline = Date.now() + userTimeout;
        this.onStep('user');
      }
    }
    throw new Error(`sign-in took too long${lastError ? `: ${lastError}` : ''}`);
  }

  // Reads rounds, scores and times from IOE's api with the signed-in token.
  async update() {
    const [games, schedule, history] = await Promise.all(
      [API.games, API.schedule, API.history].map((path) => this.#call(path)),
    );
    this.dashboard = buildDashboard(games, schedule, history);
    return this.dashboard;
  }

  async refresh() {
    if (this.page?.alive && this.#auth) {
      try {
        return await this.update();
      } catch {
        // token expired: sign in again below
      }
    }
    await this.signIn();
    return this.dashboard;
  }

  async close() {
    this.#password = '';
    this.#auth = null;
    this.dashboard = null;
    await this.page?.close();
    this.page = null;
  }
}
