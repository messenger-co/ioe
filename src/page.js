// Every export here is stringified and run inside the page, so none may use outside names.

export function scanRound() {
  const text = (el) => (el?.innerText ?? '').trim();
  if (location.hostname === 'edu.go.vn') {
    return { needsLogin: location.pathname.includes('dang-nhap'), tests: [] };
  }
  // Signed out, the page renders "Vòng Tự luyện undefined" instead of redirecting.
  if (/Vòng Tự luyện undefined/.test(document.body?.innerText ?? '')) {
    return { needsLogin: true, tests: [] };
  }
  if (location.hostname === 'ioe.vn' && !location.pathname.startsWith('/hoc-sinh')) {
    return { needsLogin: false, elsewhere: true, tests: [] };
  }
  const tests = [...document.querySelectorAll('tr')].flatMap((row) => {
    const cells = [...row.querySelectorAll('td')].map(text);
    const match = /^Bài thi số (\d+)$/.exec(cells[0] ?? '');
    if (!match) return [];
    const canStart = [...row.querySelectorAll('button')].some((b) => text(b) === 'Làm bài' && !b.disabled);
    return [{ n: Number(match[1]), attempts: Number(cells[1]), score: Number(cells[2]), canStart }];
  });
  const round = /Vòng Tự luyện (\d+)/.exec(document.body?.innerText ?? '')?.[1];
  const record = [...document.querySelectorAll('button')].find((b) => text(b) === 'Ghi lại kết quả');
  return {
    needsLogin: false,
    round: round ? Number(round) : null,
    tests,
    canRecord: Boolean(record) && !record.disabled,
  };
}

// The edu.go.vn sign-in form, as built on 2026-12-28.
export function loginState() {
  const visible = (el) => el.getClientRects().length > 0;
  const close = [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Đóng' && visible(b));
  let box = close?.parentElement;
  for (let up = 0; up < 6 && box && !box.innerText.includes('Thất bại'); up += 1) box = box.parentElement;
  const popup = box?.innerText.includes('Thất bại')
    ? box.innerText.replace('Thất bại', '').replace(/Đóng\s*$/, '').trim()
    : '';
  const fields = [...document.querySelectorAll('form span.text-red-500')].map((el) => el.innerText.trim());
  return {
    host: location.hostname,
    hasForm: Boolean(document.querySelector('[data-testid="password-input"]')),
    error: popup || fields.filter(Boolean).join('. '),
  };
}

export function submitLogin() {
  const remember = document.querySelector('[data-testid="remember-login-checkbox"]');
  if (remember && !remember.checked) remember.click();
  const button = document.querySelector('[data-testid="login-button"]');
  button?.click();
  return Boolean(button);
}

export async function ioeCall(path, body) {
  const res = await fetch(`https://api-edu.go.vn/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  return {
    status: res.status,
    code: json.code,
    message: json.message ?? '',
    expired: json.token_expired === true,
    data: json.data ?? null,
  };
}

export function clickStart(n) {
  const row = [...document.querySelectorAll('tr')]
    .find((tr) => tr.querySelector('td')?.innerText.trim() === `Bài thi số ${n}`);
  const button = [...(row?.querySelectorAll('button') ?? [])].find((b) => b.innerText.trim() === 'Làm bài');
  button?.click();
  return Boolean(button);
}

export function clickRecord() {
  const button = [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Ghi lại kết quả');
  button?.click();
  return Boolean(button);
}

export function confirmDialog(marker) {
  const button = [...document.querySelectorAll('button')]
    .find((b) => b.innerText.trim() === 'Xác nhận' && b.getClientRects().length > 0);
  if (!button || !document.body.innerText.includes(marker)) return false;
  button.click();
  return true;
}

export function readExam() {
  if (!location.pathname.startsWith('/lam-bai/')) return null;
  let game;
  let list;
  let folder;
  if (typeof window.__require === 'function') { // Cocos Creator 2 games
    let model;
    try {
      model = window.__require('ClientData').default.AppModel;
    } catch {
      return null;
    }
    game = model?.data?.game ?? model?.game;
    list = game?.question ?? game?.questionArr?.map((item) => item.data);
    folder = 'resources';
  } else if (window.System?.entries) { // Cocos Creator 3 games
    for (const [id, module] of window.System.entries()) {
      if (id.endsWith('/gameModel.ts')) game = module.gameModel?.game;
    }
    list = game?.question;
    folder = 'main';
  }
  if (!list?.length) return null;
  const pattern = new RegExp(`assets/${folder}/index\\.(\\w+)\\.js`);
  const bundle = performance.getEntriesByType('resource')
    .map((entry) => pattern.exec(entry.name)?.[1])
    .find(Boolean);
  const subject = game.Subject ?? game.subject;
  return {
    slug: location.pathname.split('/')[2],
    build: bundle ?? null,
    passage: { content: subject?.content ?? '', type: subject?.type ?? 0 },
    totalPoint: game.totalPoint,
    questions: list.map((q) => ({
      id: q.id,
      type: q.type,
      point: q.Point,
      position: (q.STT ?? 0) + 1,
      text: q.content?.content ?? '',
      textType: q.content?.type ?? 0,
      desc: q.Description?.content ?? '',
      descType: q.Description?.type ?? 0,
      options: (q.ans ?? []).map((a) => a.content ?? ''),
      optionTypes: (q.ans ?? []).map((a) => a.type ?? 0),
    })),
  };
}

// Uses the game's own request code, so the api base url and token stay whatever the game uses.
export async function gameCall(kind, payload, seconds) {
  const load = window.__require;
  if (typeof load !== 'function') { // Cocos Creator 3: one object does all requests
    let control;
    for (const [id, module] of window.System.entries()) {
      if (id.endsWith('/gameControl.ts')) control = module.gameControl;
    }
    const send = {
      start: () => control.fetchStartGame(),
      check: () => control.fetchAnswerCheck(payload),
      finish: () => control.fetchFinishGame(payload, seconds),
    }[kind];
    let body;
    let ok = true;
    try {
      body = await send();
    } catch (error) {
      body = error;
      ok = false;
    }
    return {
      ok,
      offline: !ok && !body,
      message: body?.message ?? '',
      point: body?.data?.point ?? null,
      total: body?.data?.totalPoint ?? null,
      isPass: body?.data?.isPass ?? null,
    };
  }
  const data = load('ClientData').default;
  const http = load('HttpUtils').default;
  const command = load('ApiDefine').ApiDefine;
  const model = data.AppModel;
  const auth = { api_key: data.API_KEY, serviceCode: data.SERVICE_CODE, token: model.token };
  const exam = { examKey: model.game.examKey };
  const client = { IPClient: data.IpClient, deviceId: data.DeviceId };
  const requests = {
    start: [command.START_GAME, { ...auth, ...exam, gameId: model.game.gameId, deviceId: '', IPClient: '' }],
    check: [command.ANSWEAR_CHECK, { ...auth, ...exam, ans: payload, ...client }],
    finish: [command.FINISH_GAME, { ...auth, ...exam, ans: payload, ...client }],
  };
  const [name, body] = requests[kind];
  const res = await new Promise((resolve) => http.postApi(name, body, resolve, false));
  const out = res.data?.data;
  return {
    ok: res.success,
    offline: res.internetError,
    message: res.data?.message ?? '',
    point: out?.point ?? null,
    total: out?.totalPoint ?? null,
    isPass: out?.isPass ?? null,
  };
}
