import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';

function findBrowser() {
  // IOE_BROWSER, when set, is the only browser used.
  const candidates = process.env.IOE_BROWSER ? [process.env.IOE_BROWSER] : [
    `${process.env['ProgramFiles(x86)']}\\Microsoft\\Edge\\Application\\msedge.exe`,
    `${process.env.ProgramFiles}\\Microsoft\\Edge\\Application\\msedge.exe`,
    `${process.env.ProgramFiles}\\Google\\Chrome\\Application\\chrome.exe`,
    `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
  ];
  const found = candidates.find((path) => existsSync(path));
  if (!found) throw new Error('no edge or chrome found. set IOE_BROWSER to the .exe');
  return found;
}

// DevTools protocol over the browser's debugging pipe: no tcp port for anything else to attach to.
// Unless `visible`, the window is an ordinary one placed off screen.
export async function launch(profileDir, { visible = false } = {}) {
  const child = spawn(findBrowser(), [
    '--remote-debugging-pipe',
    `--user-data-dir=${profileDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
    '--window-size=1100,850',
    ...(visible ? [] : ['--window-position=-32000,-32000']),
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });

  const [, , , toBrowser, fromBrowser] = child.stdio;
  const pending = new Map();
  const listeners = new Map();
  let nextId = 1;
  let buffer = '';
  let closed = false;

  const fail = () => {
    closed = true;
    for (const request of pending.values()) request.reject(new Error('browser closed'));
    pending.clear();
  };
  const exited = new Promise((resolve) => {
    child.once('exit', resolve);
    child.once('error', resolve);
  });
  child.on('exit', fail);
  child.on('error', fail);
  toBrowser.on('error', fail);
  fromBrowser.on('error', fail);
  fromBrowser.on('close', fail);

  fromBrowser.setEncoding('utf8');
  fromBrowser.on('data', (chunk) => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf('\0')) >= 0) {
      const message = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      if (message.method) {
        listeners.get(message.method)?.(message.params);
        continue;
      }
      const request = pending.get(message.id);
      if (!request) continue;
      pending.delete(message.id);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
    }
  });

  function send(method, params = {}, sessionId) {
    if (closed) return Promise.reject(new Error('browser closed'));
    const id = nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`${method} timed out`));
      }, 60_000);
      pending.set(id, {
        resolve: (value) => { clearTimeout(timer); resolve(value); },
        reject: (error) => { clearTimeout(timer); reject(error); },
      });
      toBrowser.write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
    });
  }

  async function close() {
    if (!closed) await send('Browser.close').catch(() => {});
    const timer = setTimeout(() => child.kill(), 8000);
    if (child.exitCode === null && child.signalCode === null) await exited;
    clearTimeout(timer);
  }

  try {
    const { targetInfos } = await send('Target.getTargets');
    const targetId = targetInfos.find((target) => target.type === 'page')?.targetId
      ?? (await send('Target.createTarget', { url: 'about:blank' })).targetId;
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });

    const run = async (fn, ...args) => {
      const reply = await send('Runtime.evaluate', {
        expression: `(${fn})(...${JSON.stringify(args)})`,
        awaitPromise: true,
        returnByValue: true,
      }, sessionId);
      if (reply.exceptionDetails) {
        throw new Error(reply.exceptionDetails.exception?.description?.split('\n')[0] ?? 'page script failed');
      }
      return reply.result.value;
    };

    return {
      close,
      run,
      get alive() {
        return !closed;
      },
      async goto(url) {
        const { errorText } = await send('Page.navigate', { url }, sessionId);
        if (errorText) throw new Error(`could not open ${url}: ${errorText}`);
      },
      // Types through the browser's input pipeline, so the text never becomes part of a page script.
      async type(selector, text) {
        const focused = await run((query) => {
          const field = document.querySelector(query);
          field?.focus();
          field?.select?.();
          return Boolean(field);
        }, selector);
        if (!focused) throw new Error(`no field ${selector}`);
        await send('Input.insertText', { text }, sessionId);
      },
      async watchRequests(handler) {
        listeners.set('Network.requestWillBeSent', ({ request }) => handler(request.url, request.postData, request.headers));
        await send('Network.enable', {}, sessionId);
      },
      // Hands over the status and body of each reply whose address `wanted` accepts.
      async watchReplies(wanted, handler) {
        const replies = new Map();
        listeners.set('Network.responseReceived', ({ requestId, response, type }) => {
          if (type !== 'Preflight' && wanted(response.url)) replies.set(requestId, response.status);
        });
        listeners.set('Network.loadingFinished', ({ requestId }) => {
          const status = replies.get(requestId);
          if (status === undefined) return;
          replies.delete(requestId);
          send('Network.getResponseBody', { requestId }, sessionId)
            .then(({ body }) => handler(status, body))
            .catch(() => {});
        });
        await send('Network.enable', {}, sessionId);
      },
      // Brings the window on screen, for the times a person has to do something in it.
      async reveal() {
        const { windowId } = await send('Browser.getWindowForTarget', { targetId });
        await send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'normal' } });
        await send('Browser.setWindowBounds', { windowId, bounds: { left: 80, top: 60 } });
      },
    };
  } catch (error) {
    await close();
    throw new Error(`browser did not start (is this account's window already open?): ${error.message}`);
  }
}
