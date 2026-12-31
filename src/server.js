import { spawn } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { Account, NeedsPassword, profileDirFor } from './account.js';
import { keepAwake } from './awake.js';
import { createGroq } from './groq.js';
import { createIoe } from './ioe.js';
import { runRounds } from './runner.js';
import { protect, unprotect } from './secrets.js';
import { DATA, load, loadConfig, save } from './store.js';

const PORT = Number(process.env.PORT) || 8377;
const URL_HERE = `http://127.0.0.1:${PORT}`;
const PUBLIC = new URL('../public/', import.meta.url);
const FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
};

const config = loadConfig();
const bank = load('bank.json', {});
const logs = [];
const live = new Map(); // username -> what this session knows about the account
const runQueue = [];
const signQueue = [];
let running = 0;
let signing = false;

const saveConfig = () => save('config.json', config);

const log = (who, message) => {
  const line = `${new Date().toLocaleTimeString('en-GB')} ${who}: ${message}`;
  logs.push(line);
  if (logs.length > 600) logs.shift();
  console.log(line);
};

const keys = () => (config.groqKeys.length ? config.groqKeys : [process.env.GROQ_API_KEY].filter(Boolean));

const groqFromConfig = (who, stopRequested = () => false) => {
  const { chatModel, visionModel, sttModel } = config;
  const onWait = (seconds, limit) => log(who, `groq free limit reached${limit}, waiting ${seconds}s`);
  // A wait for Groq can be long: Stop must end it.
  const pause = async (ms) => {
    for (let waited = 0; waited < ms; waited += 500) {
      if (stopRequested()) throw Object.assign(new Error('stopped'), { name: 'Stopped' });
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  };
  const onSpare = (model) => log(who, `groq: ${chatModel} is at its limit, ${model} answers instead`);
  return keys().length ? createGroq({ keys: keys(), chatModel, visionModel, sttModel, onWait, onSpare, pause }) : null;
};

function learn(confirmed) {
  for (const { q, ans } of confirmed) bank[q.id] = { text: q.text, ans };
  if (confirmed.length) save('bank.json', bank);
}

const STEPS = {
  browser: 'opening the hidden browser',
  ioe: 'connecting to ioe',
  typing: 'signing in',
  waiting: 'waiting for ioe',
  user: 'ioe needs something from you, finish it in the window that appeared',
};

const BUSY = ['signing-in', 'waiting', 'running', 'stopping'];
const saved = (username) => config.accounts.find((account) => account.username === username);

function entry(username) {
  let item = live.get(username);
  if (!item) {
    item = { username, phase: 'idle', step: '', message: '', dashboard: null, progress: null, stop: false };
    item.account = new Account(username, {
      dataDir: DATA,
      visible: () => config.showWindow,
      onStep: (step) => {
        item.step = step;
        log(username, STEPS[step]);
      },
    });
    live.set(username, item);
  }
  return item;
}

// The stored password is only decrypted when an account is about to be used.
async function loadPassword(item) {
  const secret = saved(item.username)?.secret;
  if (!item.account.hasPassword && secret) item.account.setPassword(await unprotect(secret));
}

function summarise(item) {
  const account = saved(item.username);
  const { dashboard } = item;
  if (!account || !dashboard) return;
  account.name = dashboard.profile.name || account.name;
  const needed = dashboard.tests.filter((test) => !test.optional);
  account.summary = {
    round: dashboard.currentRound,
    tests: needed.filter((test) => test.status === 2).length,
    roundsDone: dashboard.totals.done,
    score: dashboard.totals.score,
  };
  saveConfig();
}

function progressFor(item) {
  const find = (n) => item.progress.tests.find((test) => test.n === n);
  return {
    round(round, tests) {
      item.progress = {
        round,
        tests: tests.map((test) => ({
          n: test.n,
          state: test.status === 2 ? 'done' : test.attempts ? 'failed' : 'todo',
          score: test.attempts ? test.score : null,
        })),
      };
    },
    test(n, change) {
      Object.assign(find(n) ?? {}, change);
    },
  };
}

async function refresh(item) {
  item.dashboard = await createIoe(item.account).dashboard();
  summarise(item);
}

// Runs one job with the account's browser open only while it lasts.
async function perform(item, kind) {
  item.message = '';
  item.connected = false;
  item.account.resume();
  try {
    await loadPassword(item);
    await item.account.connect();
    await refresh(item);
    item.connected = true;
    if (kind === 'signin') {
      log(item.username, 'SIGNED IN!');
      item.phase = 'ready';
    } else {
      const result = await runRounds({
        ioe: createIoe(item.account),
        settings: structuredClone(config),
        bank,
        groq: groqFromConfig(item.username, () => item.stop),
        log: (message) => log(item.username, message),
        stopRequested: () => item.stop,
        learn,
        dump: (exam) => save(`unknown/${exam.slug.replace(/[^\w-]/g, '')}.json`, exam),
        progress: progressFor(item),
      });
      item.message = result.message;
      item.phase = result.stopped ? 'stopped' : 'done';
      log(item.username, result.message);
      await refresh(item);
    }
  } catch (error) {
    if (item.stop) {
      item.message = '';
      item.phase = 'stopped';
      log(item.username, 'stopped');
    } else {
      item.message = error.message;
      item.phase = error instanceof NeedsPassword ? 'need-password' : 'error';
      log(item.username, `stopped: ${error.message}`);
    }
    // A password IOE refused must not be tried again on every start.
    if (error.rejected && saved(item.username)?.secret) {
      delete saved(item.username).secret;
      saveConfig();
    }
    if (kind === 'run' && !item.stop) await refresh(item).catch(() => {});
  } finally {
    item.step = '';
    item.stop = false;
    await item.account.close().catch(() => {});
  }
}

// Sign-ins go one at a time; runs go `parallel` at a time.
function pump() {
  if (!signing && signQueue.length) {
    signing = true;
    const item = signQueue.shift();
    perform(item, 'signin').finally(() => {
      signing = false;
      pump();
    });
  }
  while (running < config.parallel && runQueue.length) {
    const item = runQueue.shift();
    running += 1;
    item.phase = 'running';
    perform(item, 'run').finally(() => {
      running -= 1;
      pump();
    });
  }
  keepAwake(running > 0 || signing);
}

function stop(item) {
  const queue = [runQueue, signQueue].find((list) => list.includes(item));
  if (queue) {
    queue.splice(queue.indexOf(item), 1);
    item.phase = 'stopped';
    return;
  }
  if (!['signing-in', 'running'].includes(item.phase)) return;
  item.stop = true;
  item.phase = 'stopping';
  // Once tests are under way the current one is finished first. Before that, drop it now.
  if (item.connected) log(item.username, 'will stop after the current test is submitted');
  else item.account.cancel();
}

function signIn(username) {
  const item = entry(username);
  if (BUSY.includes(item.phase)) return;
  item.phase = 'signing-in';
  signQueue.push(item);
  pump();
}

function publicState() {
  return {
    settings: {
      keyCount: keys().length,
      chatModel: config.chatModel,
      visionModel: config.visionModel,
      sttModel: config.sttModel,
      timing: config.timing,
      autoRecord: config.autoRecord,
      roundsPerRun: config.roundsPerRun,
      parallel: config.parallel,
      showWindow: config.showWindow,
    },
    accounts: config.accounts.map((account) => {
      const item = live.get(account.username);
      return {
        username: account.username,
        name: account.name ?? '',
        hasSaved: Boolean(account.secret),
        summary: account.summary ?? null,
        phase: item?.phase ?? 'idle',
        step: item?.step ?? '',
        message: item?.message ?? '',
        progress: item?.progress ?? null,
        dashboard: item?.dashboard ?? null,
      };
    }),
    logs,
  };
}

function usernames(body) {
  const list = Array.isArray(body.usernames) ? body.usernames : [];
  return list.filter((username) => saved(username));
}

const clamp = (value, low, high, fallback) =>
  Number.isFinite(Number(value)) ? Math.min(high, Math.max(low, Number(value))) : fallback;

async function addAccounts({ accounts, save: keep }) {
  if (!Array.isArray(accounts) || !accounts.length || accounts.length > 50) throw new Error('add 1 to 50 accounts');
  const clean = accounts.map(({ username, password }) => {
    const name = typeof username === 'string' ? username.trim() : '';
    if (!name || name.length > 60 || /[\r\n\t|]/.test(name)) throw new Error('enter your ioe username');
    if (typeof password !== 'string' || password.length < 6 || password.length > 100 || /[\r\n]/.test(password)) {
      throw new Error(`${name}: the password has at least 6 characters`);
    }
    return { username: name, password };
  });
  for (const { username, password } of clean) {
    const item = entry(username);
    if (BUSY.includes(item.phase)) throw new Error(`${username} is busy`);
    let account = saved(username);
    if (!account) {
      account = { username, name: '' };
      config.accounts.push(account);
    }
    if (keep) account.secret = await protect(password);
    else delete account.secret;
    item.account.setPassword(password);
    saveConfig();
    signIn(username);
  }
}

const actions = {
  '/api/add': addAccounts,
  '/api/signin': (body) => usernames(body).forEach(signIn),
  '/api/start': (body) => {
    for (const username of usernames(body)) {
      const item = entry(username);
      if (BUSY.includes(item.phase)) continue;
      Object.assign(item, { phase: 'waiting', message: '', progress: null, stop: false });
      runQueue.push(item);
    }
    pump();
  },
  '/api/stop': (body) => {
    for (const username of usernames(body)) stop(entry(username));
  },
  '/api/remove': async (body) => {
    for (const username of usernames(body)) {
      const item = live.get(username);
      if (item?.connected && ['running', 'stopping'].includes(item.phase)) throw new Error(`stop ${username} first`);
      if (item) {
        stop(item);
        await item.account.cancel(); // lets go of the browser profile
      }
      config.accounts = config.accounts.filter((account) => account.username !== username);
      live.delete(username);
      saveConfig();
      rmSync(profileDirFor(DATA, username), { recursive: true, force: true, maxRetries: 3 });
    }
  },
  '/api/settings': (body) => {
    if (typeof body.groqKeys === 'string' && body.groqKeys.trim()) {
      config.groqKeys = body.groqKeys.split(/[\s,]+/).filter(Boolean).slice(0, 10);
    }
    for (const field of ['chatModel', 'visionModel', 'sttModel']) {
      if (typeof body[field] === 'string' && body[field].trim()) config[field] = body[field].trim();
    }
    for (const [type, range] of Object.entries(body.timing ?? {})) {
      if (!Object.hasOwn(config.timing, type) || !Array.isArray(range)) continue;
      const min = clamp(range[0], 5, 600, config.timing[type][0]);
      config.timing[type] = [min, clamp(range[1], min, 600, min)];
    }
    config.roundsPerRun = Math.round(clamp(body.roundsPerRun, 1, 35, config.roundsPerRun));
    config.parallel = Math.round(clamp(body.parallel, 1, 3, config.parallel));
    if (typeof body.autoRecord === 'boolean') config.autoRecord = body.autoRecord;
    if (typeof body.showWindow === 'boolean') config.showWindow = body.showWindow;
    saveConfig();
    pump();
  },
  '/api/test-key': async () => {
    const all = keys();
    if (!all.length) throw new Error('no groq key saved');
    const { chatModel, visionModel, sttModel } = config;
    for (const [index, key] of all.entries()) {
      const models = await createGroq({ keys: [key], chatModel, visionModel, sttModel }).models()
        .catch((error) => { throw new Error(`key ${index + 1}: ${error.message}`); });
      const missing = [chatModel, visionModel, sttModel].filter((model) => !models.includes(model));
      if (missing.length) throw new Error(`key ${index + 1} works, but has no ${missing.join(', ')}`);
    }
    log('groq', `${all.length} key(s) and all models work`);
  },
};

async function readJson(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 30_000) throw new Error('request too large');
  }
  try {
    return JSON.parse(raw || '{}');
  } catch {
    // The parse error would quote the body, which can hold a password.
    throw new Error('bad request');
  }
}

const server = createServer(async (req, res) => {
  const reply = (status, type, body) => {
    res.writeHead(status, {
      'Content-Type': type,
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'",
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(body);
  };
  const json = (status, value) => reply(status, 'application/json', JSON.stringify(value));
  try {
    // Host and header checks stop other websites from driving this server through your browser.
    if (![`127.0.0.1:${PORT}`, `localhost:${PORT}`].includes(req.headers.host)) return json(403, { error: 'bad host' });
    if (req.method === 'GET' && Object.hasOwn(FILES, req.url)) {
      const [file, type] = FILES[req.url];
      return reply(200, type, readFileSync(new URL(file, PUBLIC)));
    }
    if (req.method === 'GET' && req.url === '/api/state') return json(200, publicState());
    if (req.method === 'POST' && Object.hasOwn(actions, req.url)) {
      const { origin } = req.headers;
      if (req.headers['x-ioe-manager'] !== '1' || (origin && origin !== `http://${req.headers.host}`)) {
        return json(403, { error: 'forbidden' });
      }
      await actions[req.url](await readJson(req));
      return json(200, { ok: true });
    }
    return json(404, { error: 'not found' });
  } catch (error) {
    return json(400, { error: error.message });
  }
});

function openInBrowser() {
  if (!process.argv.includes('--open')) return;
  const [command, args] = process.platform === 'win32'
    ? ['cmd', ['/c', 'start', '', URL_HERE]]
    : [process.platform === 'darwin' ? 'open' : 'xdg-open', [URL_HERE]];
  spawn(command, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}

server.on('error', (error) => {
  if (error.code !== 'EADDRINUSE') throw error;
  console.log(`the manager is already running, or port ${PORT} is taken: ${URL_HERE}`);
  process.exitCode = 1;
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`ioe manager: ${URL_HERE}`);
  openInBrowser();
});

process.once('SIGINT', async () => {
  await Promise.allSettled([...live.values()].map((item) => item.account.close()));
  process.exit(0);
});
