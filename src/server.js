import { spawn } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { Account, NeedsPassword, profileDirFor } from './account.js';
import { createGroq } from './groq.js';
import { runAccount } from './runner.js';
import { DATA, DEFAULTS, load, save } from './store.js';

const PORT = Number(process.env.PORT) || 8377;
const URL_HERE = `http://127.0.0.1:${PORT}`;
const PUBLIC = new URL('../public/', import.meta.url);
const FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/demo-data.js': ['demo-data.js', 'text/javascript; charset=utf-8'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
};

const config = { ...DEFAULTS, ...load('config.json', DEFAULTS) };
config.accounts = config.accounts.filter((entry) => entry?.username);
const bank = load('bank.json', {});
const logs = [];
const queue = [];
const live = new Map(); // username -> { account, phase, message }
let runningJob = null;

const log = (who, message) => {
  const line = `${new Date().toLocaleTimeString('en-GB')} ${who}: ${message}`;
  logs.push(line);
  if (logs.length > 500) logs.shift();
  console.log(line);
};

const groqFromConfig = () => {
  const key = config.groqKey || process.env.GROQ_API_KEY;
  const { chatModel, visionModel, sttModel } = config;
  return key ? createGroq({ key, chatModel, visionModel, sttModel }) : null;
};

function learn(confirmed) {
  for (const { q, ans } of confirmed) bank[q.id] = { text: q.text, ans };
  if (confirmed.length) save('bank.json', bank);
}

const STEPS = {
  browser: 'opening the browser',
  ioe: 'opening ioe',
  typing: 'filling in the sign-in form',
  waiting: 'waiting for ioe',
  user: 'ioe needs something from you, finish it in the edge window',
};

function entry(username) {
  let item = live.get(username);
  if (!item) {
    item = { phase: 'signed-out', step: '', message: '' };
    item.account = new Account(username, {
      dataDir: DATA,
      onStep: (step) => {
        item.step = step;
        log(username, STEPS[step]);
      },
    });
    live.set(username, item);
  }
  return item;
}

const busy = (item) => ['signing-in', 'queued', 'running', 'stopping', 'refreshing'].includes(item.phase);

function remember(username, name) {
  const known = config.accounts.find((other) => other.username === username);
  if (!known) config.accounts.push({ username, name });
  else known.name = name || known.name;
  save('config.json', config);
}

// Sign-in and refresh run in the background; the page follows them through /api/state.
function inBackground(username, phase, work) {
  const item = entry(username);
  if (busy(item)) throw new Error('this account is busy');
  Object.assign(item, { phase, step: '', message: '' });
  work(item.account)
    .then(() => {
      item.phase = 'signed-in';
      remember(username, item.account.dashboard?.profile.name ?? '');
    })
    .catch((error) => {
      item.phase = error instanceof NeedsPassword ? 'need-password' : 'error';
      item.message = error.message;
      log(username, `stopped: ${error.message}`);
      if (!item.account.dashboard) item.account.close().catch(() => {});
    });
}

async function pump() {
  if (runningJob || !queue.length) return;
  runningJob = queue.shift();
  const { username } = runningJob;
  const item = entry(username);
  const say = (message) => log(username, message);
  item.phase = 'running';
  try {
    item.message = await runAccount({
      account: item.account,
      settings: { ...config },
      bank,
      groq: groqFromConfig(),
      log: say,
      stopRequested: () => runningJob.stop,
      learn,
      dump: (exam) => save(`unknown/${exam.slug.replace(/[^\w-]/g, '')}.json`, exam),
    });
    say(item.message);
    item.phase = 'signed-in';
  } catch (error) {
    item.message = error.message;
    item.phase = item.account.signedIn ? 'signed-in' : 'error';
    say(`stopped: ${error.message}`);
  } finally {
    runningJob = null;
    pump();
  }
}

function publicState() {
  const names = new Set([...config.accounts.map((account) => account.username), ...live.keys()]);
  return {
    settings: {
      hasKey: Boolean(config.groqKey || process.env.GROQ_API_KEY),
      chatModel: config.chatModel,
      visionModel: config.visionModel,
      sttModel: config.sttModel,
      delayMin: config.delayMin,
      delayMax: config.delayMax,
      autoRecord: config.autoRecord,
      maxRounds: config.maxRounds,
    },
    accounts: [...names].map((username) => {
      const item = live.get(username);
      const known = config.accounts.find((account) => account.username === username);
      return {
        username,
        name: known?.name ?? '',
        // false while a first sign-in has not succeeded, e.g. a mistyped username
        saved: Boolean(known),
        phase: item?.phase ?? 'signed-out',
        step: item?.step ?? '',
        message: item?.message ?? '',
        dashboard: item?.account.dashboard ?? null,
      };
    }),
    banked: Object.keys(bank).length,
    logs,
  };
}

function usernameFrom(body) {
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  if (!username || username.length > 60 || /[\r\n\t]/.test(username)) throw new Error('enter your ioe username');
  return username;
}

const clamp = (value, low, high, fallback) =>
  Number.isFinite(Number(value)) ? Math.min(high, Math.max(low, Number(value))) : fallback;

const actions = {
  '/api/login': (body) => {
    const username = usernameFrom(body);
    const { password } = body;
    if (typeof password !== 'string' || password.length < 6 || password.length > 100) {
      throw new Error('the password has at least 6 characters');
    }
    inBackground(username, 'signing-in', (account) => account.signIn(password).then(() => log(username, 'SIGNED IN!')));
  },
  // A saved account may still be signed in inside its browser profile.
  '/api/open': (body) => {
    const username = usernameFrom(body);
    inBackground(username, 'signing-in', (account) => account.signIn().then(() => log(username, 'SIGNED IN!')));
  },
  '/api/refresh': (body) => {
    const username = usernameFrom(body);
    if (!live.get(username)?.account.dashboard) throw new Error('sign in first');
    inBackground(username, 'refreshing', (account) => account.refresh());
  },
  '/api/run': (body) => {
    const username = usernameFrom(body);
    const item = live.get(username);
    if (!item?.account.dashboard) throw new Error('sign in first');
    if (busy(item)) throw new Error('this account is busy');
    Object.assign(item, { phase: 'queued', message: '' });
    queue.push({ username, stop: false });
    pump();
  },
  '/api/stop': (body) => {
    const username = usernameFrom(body);
    const waiting = queue.findIndex((job) => job.username === username);
    if (waiting >= 0) {
      queue.splice(waiting, 1);
      entry(username).phase = 'signed-in';
    } else if (runningJob?.username === username) {
      runningJob.stop = true;
      entry(username).phase = 'stopping';
      log(username, 'will stop after the current test is submitted');
    }
  },
  '/api/signout': async (body) => {
    const username = usernameFrom(body);
    const item = live.get(username);
    if (!item) return;
    if (['queued', 'running', 'stopping'].includes(item.phase)) throw new Error('stop the run first');
    await item.account.close();
    live.delete(username);
  },
  '/api/forget': async (body) => {
    const username = usernameFrom(body);
    await actions['/api/signout']({ username });
    config.accounts = config.accounts.filter((account) => account.username !== username);
    save('config.json', config);
    rmSync(profileDirFor(DATA, username), { recursive: true, force: true, maxRetries: 3 });
  },
  '/api/settings': (body) => {
    if (typeof body.groqKey === 'string' && body.groqKey.trim()) config.groqKey = body.groqKey.trim();
    for (const field of ['chatModel', 'visionModel', 'sttModel']) {
      if (typeof body[field] === 'string' && body[field].trim()) config[field] = body[field].trim();
    }
    config.delayMin = clamp(body.delayMin, 1, 30, config.delayMin);
    config.delayMax = clamp(body.delayMax, config.delayMin, 30, Math.max(config.delayMin, config.delayMax));
    config.maxRounds = Math.round(clamp(body.maxRounds, 1, 35, config.maxRounds));
    if (typeof body.autoRecord === 'boolean') config.autoRecord = body.autoRecord;
    save('config.json', config);
  },
  '/api/test-key': async () => {
    const groq = groqFromConfig();
    if (!groq) throw new Error('no key saved');
    const models = await groq.models();
    const missing = [config.chatModel, config.visionModel, config.sttModel].filter((model) => !models.includes(model));
    if (missing.length) throw new Error(`the key works, but these models are not available: ${missing.join(', ')}`);
    log('groq', 'key and all models work');
  },
};

async function readJson(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 10_000) throw new Error('request too large');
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
