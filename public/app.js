import { demoState } from './demo-data.js';

// Anywhere but this PC (the GitHub Pages copy) shows made-up data and takes no sign-ins.
const DEMO = !['127.0.0.1', 'localhost'].includes(location.hostname);
const REPO = 'https://github.com/messenger-co/ioe';

const TEXT = {
  en: {
    unofficial: 'unofficial',
    signInTitle: 'Sign in to IOE',
    signInNote: 'Your password goes only to IOE’s sign-in page, from this PC. It is never saved.',
    username: 'IOE username',
    password: 'Password',
    show: 'Show',
    hide: 'Hide',
    signIn: 'Sign in',
    needUsername: 'Enter your IOE username.',
    shortPassword: 'The password has at least 6 characters.',
    savedAccounts: 'Saved accounts',
    continueAs: (who) => `Continue as ${who}`,
    forget: 'Forget',
    forgetAsk: (who) => `Forget ${who}? This deletes its saved browser sign-in on this PC.`,
    back: 'Back to dashboard',
    signedIn: 'SIGNED IN! ✅',
    step_browser: 'Opening the browser…',
    step_ioe: 'Opening IOE…',
    step_typing: 'Filling in the sign-in form…',
    step_waiting: 'Waiting for IOE…',
    step_user: 'IOE needs something from you. Finish it in the Edge window.',
    yourRound: 'Your round',
    completed: 'Rounds done',
    totalScore: 'Total score',
    totalTime: 'Total time',
    ioeRound: 'IOE is on round',
    behind: (n) => (n > 0 ? `You are ${n} round${n === 1 ? '' : 's'} behind.` : 'You are up to date.'),
    progress: (done, all) => `${done} of ${all} rounds done`,
    thisRound: (n) => `Round ${n ?? '?'}`,
    test: 'Test',
    status: 'Status',
    tries: 'Tries',
    score: 'Score',
    time: 'Time',
    autorun: 'Auto-run',
    testName: (n) => `Test ${n}`,
    speaking: 'Speaking (optional)',
    ready: 'ready',
    notMapped: 'not supported yet',
    manual: 'do it yourself',
    done: 'done',
    todo: 'to do',
    run: '▶ Run this round',
    stop: '■ Stop',
    refresh: '↻ Refresh',
    signOut: 'Sign out',
    keepGoing: 'Record the result and go on to the next round',
    lockWarning: 'Recording a round locks its optional speaking test for good.',
    maxRounds: 'Rounds per run',
    noKey: 'Listening and some other questions need a Groq key. Add one in settings (⚙).',
    unmappedRound: 'Some tests in this round use games the app does not know yet. It stops before starting them.',
    running: 'Running… keep the Edge window open.',
    queued: 'Waiting for another account to finish…',
    stopping: 'Stopping after the current test…',
    refreshing: 'Refreshing…',
    chartTitle: 'Every round',
    byScore: 'Score',
    byTime: 'Time',
    rounds: 'Rounds',
    round: 'Round',
    opens: 'Opens',
    recorded: 'Recorded',
    state_done: 'done',
    state_current: 'your round',
    state_open: 'open',
    state_locked: 'locked',
    all: 'All',
    export: 'Export CSV',
    ranks: 'Your rank',
    rankSchool: 'School',
    rankWard: 'Ward',
    rankProvince: 'Province',
    rankNation: 'Nation',
    log: 'Activity log',
    addAccount: '+ Add account',
    settings: 'Settings',
    groqKey: 'Groq API key',
    keySaved: 'saved (type to replace)',
    chatModel: 'Answer model',
    visionModel: 'Picture model',
    sttModel: 'Audio model',
    delayMin: 'Min seconds per answer',
    delayMax: 'Max seconds per answer',
    save: 'Save',
    testKey: 'Test key',
    close: 'Close',
    saved: 'Saved.',
    keyWorks: 'The key and both models work.',
    offline: 'The manager is not running. Start it again with start.bat.',
    demoTitle: 'This is a demo with made-up data',
    demoText: 'The real app runs on your own PC, so your IOE password never passes through anyone’s server.',
    demoStep1: 'Install Node.js 22 or newer from nodejs.org.',
    demoStep2: 'Download the app and unzip it.',
    demoStep3: 'Double-click start.bat. A page opens; sign in there.',
    download: 'Download the app',
    source: 'Source code',
    demoOnly: 'Demo only. Download the app to use your account.',
    accounts: 'Accounts',
    account: 'Account',
    testsDone: 'Tests done',
    startAll: '▶ Start all',
    start: 'Start',
    stopShort: 'Stop',
    'phase_signed-in': 'signed in',
    'phase_signed-out': 'signed out',
    'phase_signing-in': 'signing in',
    'phase_need-password': 'needs password',
    phase_error: 'error',
    phase_queued: 'queued',
    phase_running: 'running',
    phase_stopping: 'stopping',
    phase_refreshing: 'refreshing',
  },
  vi: {
    unofficial: 'không chính thức',
    signInTitle: 'Đăng nhập IOE',
    signInNote: 'Mật khẩu chỉ được gửi tới trang đăng nhập của IOE, từ chính máy này. Ứng dụng không lưu mật khẩu.',
    username: 'Tên đăng nhập IOE',
    password: 'Mật khẩu',
    show: 'Hiện',
    hide: 'Ẩn',
    signIn: 'Đăng nhập',
    needUsername: 'Nhập tên đăng nhập IOE.',
    shortPassword: 'Mật khẩu có ít nhất 6 ký tự.',
    savedAccounts: 'Tài khoản đã lưu',
    continueAs: (who) => `Tiếp tục với ${who}`,
    forget: 'Xoá',
    forgetAsk: (who) => `Xoá ${who}? Phiên đăng nhập đã lưu trên máy này sẽ bị xoá.`,
    back: 'Về bảng điều khiển',
    signedIn: 'ĐĂNG NHẬP THÀNH CÔNG! ✅',
    step_browser: 'Đang mở trình duyệt…',
    step_ioe: 'Đang mở IOE…',
    step_typing: 'Đang điền thông tin đăng nhập…',
    step_waiting: 'Đang chờ IOE…',
    step_user: 'IOE cần bạn thao tác. Hãy hoàn tất trong cửa sổ Edge.',
    yourRound: 'Vòng của bạn',
    completed: 'Vòng đã xong',
    totalScore: 'Tổng điểm',
    totalTime: 'Tổng thời gian',
    ioeRound: 'IOE đang ở vòng',
    behind: (n) => (n > 0 ? `Bạn đang chậm ${n} vòng.` : 'Bạn đã theo kịp.'),
    progress: (done, all) => `Đã xong ${done}/${all} vòng`,
    thisRound: (n) => `Vòng ${n ?? '?'}`,
    test: 'Bài thi',
    status: 'Trạng thái',
    tries: 'Lần thi',
    score: 'Điểm',
    time: 'Thời gian',
    autorun: 'Tự làm',
    testName: (n) => `Bài thi số ${n}`,
    speaking: 'Bài nói (tự chọn)',
    ready: 'sẵn sàng',
    notMapped: 'chưa hỗ trợ',
    manual: 'tự làm tay',
    done: 'đã làm',
    todo: 'chưa làm',
    run: '▶ Chạy vòng này',
    stop: '■ Dừng',
    refresh: '↻ Tải lại',
    signOut: 'Đăng xuất',
    keepGoing: 'Ghi lại kết quả và làm tiếp vòng sau',
    lockWarning: 'Ghi kết quả sẽ khoá vĩnh viễn bài nói tự chọn của vòng đó.',
    maxRounds: 'Số vòng mỗi lần chạy',
    noKey: 'Câu nghe và một số câu khác cần khoá Groq. Thêm trong cài đặt (⚙).',
    unmappedRound: 'Vòng này có dạng bài ứng dụng chưa biết. Ứng dụng sẽ dừng trước khi bắt đầu bài đó.',
    running: 'Đang chạy… đừng đóng cửa sổ Edge.',
    queued: 'Đang chờ tài khoản khác chạy xong…',
    stopping: 'Sẽ dừng sau bài hiện tại…',
    refreshing: 'Đang tải lại…',
    chartTitle: 'Tất cả các vòng',
    byScore: 'Điểm',
    byTime: 'Thời gian',
    rounds: 'Danh sách vòng',
    round: 'Vòng',
    opens: 'Ngày mở',
    recorded: 'Ngày ghi',
    state_done: 'đã xong',
    state_current: 'vòng của bạn',
    state_open: 'đang mở',
    state_locked: 'chưa mở',
    all: 'Tất cả',
    export: 'Xuất CSV',
    ranks: 'Xếp hạng của bạn',
    rankSchool: 'Trường',
    rankWard: 'Phường/Xã',
    rankProvince: 'Tỉnh',
    rankNation: 'Toàn quốc',
    log: 'Nhật ký',
    addAccount: '+ Thêm tài khoản',
    settings: 'Cài đặt',
    groqKey: 'Khoá API Groq',
    keySaved: 'đã lưu (nhập để thay)',
    chatModel: 'Model trả lời',
    visionModel: 'Model xem ảnh',
    sttModel: 'Model nghe',
    delayMin: 'Số giây tối thiểu mỗi câu',
    delayMax: 'Số giây tối đa mỗi câu',
    save: 'Lưu',
    testKey: 'Kiểm tra khoá',
    close: 'Đóng',
    saved: 'Đã lưu.',
    keyWorks: 'Khoá và hai model đều hoạt động.',
    offline: 'Ứng dụng chưa chạy. Mở lại bằng start.bat.',
    demoTitle: 'Đây là bản dùng thử với số liệu giả',
    demoText: 'Ứng dụng thật chạy trên máy của bạn, nên mật khẩu IOE không đi qua máy chủ của ai cả.',
    demoStep1: 'Cài Node.js 22 trở lên từ nodejs.org.',
    demoStep2: 'Tải ứng dụng về và giải nén.',
    demoStep3: 'Nhấp đúp start.bat. Trang web mở ra, đăng nhập ở đó.',
    download: 'Tải ứng dụng',
    source: 'Mã nguồn',
    demoOnly: 'Bản dùng thử. Hãy tải ứng dụng để dùng tài khoản của bạn.',
    accounts: 'Tài khoản',
    account: 'Tài khoản',
    testsDone: 'Bài đã làm',
    startAll: '▶ Chạy tất cả',
    start: 'Chạy',
    stopShort: 'Dừng',
    'phase_signed-in': 'đã đăng nhập',
    'phase_signed-out': 'chưa đăng nhập',
    'phase_signing-in': 'đang đăng nhập',
    'phase_need-password': 'cần mật khẩu',
    phase_error: 'lỗi',
    phase_queued: 'đang chờ',
    phase_running: 'đang chạy',
    phase_stopping: 'đang dừng',
    phase_refreshing: 'đang tải lại',
  },
};

const stored = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const store = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // private mode: the choice lasts until the tab closes
  }
};

let lang = stored('lang') || (navigator.language?.startsWith('vi') ? 'vi' : 'en');
const t = (key, ...args) => {
  const value = TEXT[lang][key] ?? TEXT.en[key] ?? key;
  return typeof value === 'function' ? value(...args) : value;
};

const $ = (id) => document.getElementById(id);

function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === false || value === null || value === undefined) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'class') el.className = value;
    else if (key in el && key !== 'list') el[key] = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return el;
}

function svg(tag, attrs = {}, ...children) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  el.append(...children);
  return el;
}

const drawn = new WeakMap();
// Rebuilds a section only when what it shows has changed, so typing and scrolling survive polling.
function patch(host, key, build) {
  const next = JSON.stringify([lang, key]);
  if (drawn.get(host) === next) return;
  drawn.set(host, next);
  host.replaceChildren(...[build()].flat().filter(Boolean));
}

const seconds = (total) => {
  if (total === null || total === undefined) return '–';
  const h_ = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (lang === 'vi') return [h_ && `${h_} giờ`, m && `${m} phút`, `${s} giây`].filter(Boolean).join(' ');
  return [h_ && `${h_}h`, m && `${m}m`, `${s}s`].filter(Boolean).join(' ');
};

const day = (iso) => (iso ? new Date(iso).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB') : '–');

let state = null;
let view = null;
let selected = stored('account') || '';
let pending = '';
let addingAccount = false;
let celebrateUntil = 0;
let roundFilter = 'all';
let chartBy = 'score';
let toastTimer;

function toast(message) {
  const box = $('toast');
  box.textContent = message;
  box.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('show'), 4500);
}

async function post(path, body = {}) {
  if (DEMO) {
    toast(t('demoOnly'));
    return false;
  }
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-ioe-manager': '1' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      toast((await res.json()).error);
      return false;
    }
  } catch {
    toast(t('offline'));
    return false;
  }
  await poll();
  return true;
}

const account = (username) => state?.accounts.find((entry) => entry.username === username);

function currentAccount() {
  const chosen = account(selected);
  if (chosen?.dashboard) return chosen;
  return state.accounts.find((entry) => entry.dashboard) ?? null;
}

function select(username) {
  selected = username;
  store('account', username);
}

/* ---------- sign in ---------- */

function buildLogin() {
  const username = h('input', { type: 'text', autocomplete: 'username', maxLength: 60, spellcheck: false, autocapitalize: 'none' });
  const password = h('input', { type: 'password', autocomplete: 'current-password', maxLength: 100 });
  const reveal = h('button', {
    type: 'button',
    class: 'ghost',
    onclick: () => {
      password.type = password.type === 'password' ? 'text' : 'password';
      reveal.textContent = t(password.type === 'password' ? 'show' : 'hide');
    },
  }, t('show'));
  const submit = h('button', { type: 'submit' }, t('signIn'));
  const status = h('div', { class: 'status-line', role: 'status', 'aria-live': 'polite' });
  const saved = h('div', { class: 'saved' });
  const back = h('div', {});

  const form = h('form', {
    onsubmit: async (event) => {
      event.preventDefault();
      const name = username.value.trim();
      if (!name) return toast(t('needUsername'));
      if (password.value.length < 6) return toast(t('shortPassword'));
      pending = name;
      if (await post('/api/login', { username: name, password: password.value })) password.value = '';
      return undefined;
    },
  },
  h('label', {}, t('username'), username),
  h('label', {}, t('password'), h('div', { class: 'password-row' }, password, reveal)),
  submit);

  $('main').replaceChildren(h('section', { class: 'card login' },
    h('h1', {}, t('signInTitle')),
    h('p', { class: 'muted small' }, t('signInNote')),
    form, status, saved, back));

  return () => {
    const item = account(pending);
    const working = item?.phase === 'signing-in';
    submit.disabled = working;

    patch(status, [item?.phase, item?.step, item?.message], () => {
      if (working) return [h('div', { class: 'spinner' }), h('span', {}, t(`step_${item.step || 'browser'}`))];
      if (item && ['error', 'need-password'].includes(item.phase)) return h('span', { class: 'error-text' }, item.message);
      return null;
    });

    if (item?.phase === 'need-password' && !username.value) {
      username.value = item.username;
      password.focus();
    }

    const others = state.accounts.filter((entry) => entry.saved && !entry.dashboard && entry.phase !== 'signing-in');
    patch(saved, [others.map((entry) => [entry.username, entry.name]), working], () => (others.length ? [
      h('h2', {}, t('savedAccounts')),
      ...others.map((entry) => h('div', { class: 'saved-row' },
        h('button', {
          type: 'button',
          class: 'ghost',
          disabled: working,
          onclick: () => {
            pending = entry.username;
            post('/api/open', { username: entry.username });
          },
        }, t('continueAs', entry.name || entry.username)),
        h('button', {
          type: 'button',
          class: 'quiet',
          onclick: () => {
            if (confirm(t('forgetAsk', entry.name || entry.username))) post('/api/forget', { username: entry.username });
          },
        }, t('forget')))),
    ] : null));

    patch(back, [Boolean(currentAccount())], () => (currentAccount()
      ? h('button', { type: 'button', class: 'quiet', onclick: () => { addingAccount = false; render(); } }, t('back'))
      : null));
  };
}

/* ---------- dashboard ---------- */

const stat = (label, value, note) => h('div', { class: 'stat' },
  h('div', { class: 'label' }, label),
  h('div', { class: 'value' }, String(value)),
  note ? h('div', { class: 'muted small' }, note) : null);

const pill = (kind, text) => h('span', { class: `pill ${kind}` }, text);

const table = (headers, rows) => h('div', { class: 'table-wrap' }, h('table', {},
  h('thead', {}, h('tr', {}, headers.map((text) => h('th', {}, text)))),
  h('tbody', {}, rows)));

function currentRoundCard(item) {
  const { dashboard, phase, message } = item;
  const busy = ['queued', 'running', 'stopping', 'refreshing'].includes(phase);
  const needed = dashboard.tests.filter((test) => !test.optional);
  const unmapped = needed.some((test) => !test.slug && !test.attempts);
  const { settings } = state;

  const rows = dashboard.tests.map((test) => {
    let support = pill('ready', t('ready'));
    if (test.optional) support = pill('', t('manual'));
    else if (!test.slug) support = pill('unmapped', t('notMapped'));
    return h('tr', {},
      h('td', {}, test.optional ? t('speaking') : t('testName', test.n)),
      h('td', {}, test.attempts ? pill('done', t('done')) : pill('todo', t('todo'))),
      h('td', {}, String(test.attempts)),
      h('td', {}, test.attempts ? String(test.score) : '–'),
      h('td', {}, test.attempts ? seconds(test.time) : '–'),
      h('td', {}, support));
  });

  const rounds = h('input', {
    type: 'number',
    min: 1,
    max: 35,
    value: settings.maxRounds,
    disabled: DEMO || busy,
    onchange: (event) => post('/api/settings', { maxRounds: event.target.value }),
  });

  return [
    h('div', { class: 'card-head' },
      h('h2', {}, t('thisRound', dashboard.currentRound)),
      busy ? h('div', { class: 'status-line' }, h('div', { class: 'spinner' }), h('span', {}, t(phase))) : null),
    table([t('test'), t('status'), t('tries'), t('score'), t('time'), t('autorun')], rows),
    h('div', { class: 'options' },
      h('label', {}, h('input', {
        type: 'checkbox',
        checked: settings.autoRecord,
        disabled: DEMO || busy,
        onchange: (event) => post('/api/settings', { autoRecord: event.target.checked }),
      }), ' ', t('keepGoing')),
      settings.autoRecord ? h('label', {}, t('maxRounds'), rounds) : null),
    settings.autoRecord ? h('div', { class: 'notice' }, t('lockWarning')) : null,
    settings.hasKey ? null : h('div', { class: 'notice' }, t('noKey')),
    unmapped ? h('div', { class: 'notice bad' }, t('unmappedRound')) : null,
    message && !busy ? h('div', { class: 'notice' }, message) : null,
    h('div', { class: 'actions' },
      h('button', { type: 'button', disabled: busy, onclick: () => post('/api/run', { username: item.username }) }, t('run')),
      h('button', { type: 'button', class: 'danger', disabled: !['queued', 'running'].includes(phase), onclick: () => post('/api/stop', { username: item.username }) }, t('stop')),
      h('button', { type: 'button', class: 'ghost', disabled: busy, onclick: () => post('/api/refresh', { username: item.username }) }, t('refresh')),
      h('button', { type: 'button', class: 'quiet', disabled: busy && phase !== 'refreshing', onclick: () => post('/api/signout', { username: item.username }) }, t('signOut'))),
  ];
}

const BUSY = ['signing-in', 'queued', 'running', 'stopping', 'refreshing'];

const listed = () => state.accounts.filter((entry) => entry.saved || entry.dashboard);

function accountsCard() {
  const ready = listed().filter((entry) => entry.dashboard && !BUSY.includes(entry.phase));
  const rows = listed().map((entry) => {
    const needed = entry.dashboard?.tests.filter((test) => !test.optional) ?? [];
    let action;
    if (!entry.dashboard) {
      action = h('button', {
        type: 'button',
        class: 'ghost',
        disabled: BUSY.includes(entry.phase),
        onclick: () => {
          pending = entry.username;
          addingAccount = true;
          post('/api/open', { username: entry.username });
          render();
        },
      }, t('signIn'));
    } else if (['queued', 'running'].includes(entry.phase)) {
      action = h('button', { type: 'button', class: 'danger', onclick: () => post('/api/stop', { username: entry.username }) }, t('stopShort'));
    } else {
      action = h('button', { type: 'button', disabled: BUSY.includes(entry.phase), onclick: () => post('/api/run', { username: entry.username }) }, t('start'));
    }
    return h('tr', {},
      h('td', {}, entry.dashboard
        ? h('button', { type: 'button', class: 'quiet', onclick: () => { select(entry.username); render(); } }, entry.name || entry.username)
        : entry.name || entry.username),
      h('td', {}, String(entry.dashboard?.currentRound ?? '–')),
      h('td', {}, needed.length ? `${needed.filter((test) => test.attempts).length}/${needed.length}` : '–'),
      h('td', {}, pill(['error', 'need-password'].includes(entry.phase) ? 'unmapped' : '', t(`phase_${entry.phase}`))),
      h('td', {}, action));
  });

  return [
    h('div', { class: 'card-head' },
      h('h2', {}, t('accounts')),
      h('button', {
        type: 'button',
        disabled: !ready.length,
        onclick: async () => {
          for (const entry of ready) await post('/api/run', { username: entry.username });
        },
      }, t('startAll'))),
    table([t('account'), t('round'), t('testsDone'), t('status'), ''], rows),
  ];
}

function chart(rounds) {
  const width = 700;
  const height = 140;
  const slot = width / Math.max(rounds.length, 1);
  const max = Math.max(1, ...rounds.map((round) => round[chartBy] ?? 0));
  const bars = rounds.flatMap((round, i) => {
    const value = round[chartBy];
    const tall = value === null ? 6 : Math.max(6, Math.round((value / max) * (height - 4)));
    let kind = value === null ? 'bar empty' : 'bar';
    if (round.state === 'current') kind = 'bar current';
    const label = `${t('round')} ${round.n}: ${value === null ? t(`state_${round.state}`) : chartBy === 'time' ? seconds(value) : value}`;
    const bar = svg('rect', { x: i * slot + 2, y: height - tall, width: slot - 4, height: tall, rx: 3, class: kind },
      svg('title', {}, label));
    const axis = round.n === 1 || round.n % 5 === 0
      ? [svg('text', { x: i * slot + slot / 2, y: height + 14, 'text-anchor': 'middle' }, String(round.n))]
      : [];
    return [bar, ...axis];
  });
  return svg('svg', { class: 'chart', viewBox: `0 0 ${width} ${height + 18}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': t('chartTitle') }, ...bars);
}

function exportCsv(rounds) {
  const rows = [['round', 'state', 'score', 'seconds', 'tries', 'recorded'],
    ...rounds.map((r) => [r.n, r.state, r.score ?? '', r.time ?? '', r.tries ?? '', r.recorded ?? ''])];
  const url = URL.createObjectURL(new Blob([rows.map((row) => row.join(',')).join('\r\n')], { type: 'text/csv' }));
  h('a', { href: url, download: 'ioe-rounds.csv' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const chip = (active, text, onclick) => h('button', { type: 'button', class: active ? '' : 'ghost', 'aria-pressed': String(active), onclick }, text);

function roundsCard(rounds) {
  const shown = rounds.filter((round) => roundFilter === 'all'
    || round.state === roundFilter
    || (roundFilter === 'open' && round.state === 'current'));
  return [
    h('div', { class: 'card-head' },
      h('h2', {}, t('rounds')),
      h('div', { class: 'chips' },
        ['all', 'done', 'open', 'locked'].map((name) => chip(roundFilter === name,
          name === 'all' ? t('all') : t(`state_${name}`),
          () => { roundFilter = name; render(); })),
        h('button', { type: 'button', class: 'ghost', onclick: () => exportCsv(rounds) }, t('export')))),
    table([t('round'), t('status'), t('score'), t('time'), t('tries'), t('opens'), t('recorded')],
      [...shown].reverse().map((round) => h('tr', {},
        h('td', {}, String(round.n)),
        h('td', {}, pill(round.state, t(`state_${round.state}`))),
        h('td', {}, round.score === null ? '–' : String(round.score)),
        h('td', {}, seconds(round.time)),
        h('td', {}, round.tries === null ? '–' : String(round.tries)),
        h('td', {}, day(round.opens)),
        h('td', {}, day(round.recorded))))),
  ];
}

function demoCard() {
  return h('section', { class: 'card demo' },
    h('h2', {}, t('demoTitle')),
    h('p', {}, t('demoText')),
    h('ol', {}, h('li', {}, t('demoStep1')), h('li', {}, t('demoStep2')), h('li', {}, t('demoStep3'))),
    h('div', { class: 'actions' },
      h('a', { class: 'button-link', href: `${REPO}/archive/refs/heads/main.zip` }, t('download')),
      h('a', { href: REPO }, t('source'))));
}

function buildDashboardView() {
  const parts = {
    banner: h('div', {}),
    who: h('div', {}),
    accounts: h('section', { class: 'card' }),
    stats: h('div', {}),
    progress: h('section', { class: 'card' }),
    current: h('section', { class: 'card' }),
    chart: h('section', { class: 'card' }),
    ranks: h('div', {}),
    rounds: h('section', { class: 'card' }),
  };
  const logBox = h('pre', {});
  const log = h('details', { class: 'card' }, h('summary', {}, t('log')), logBox);
  $('main').replaceChildren(...[DEMO ? demoCard() : null, ...Object.values(parts), log].filter(Boolean));

  return () => {
    const item = currentAccount();
    const { dashboard } = item;
    const { profile, totals, rounds } = dashboard;

    patch(parts.banner, [Date.now() < celebrateUntil], () => (Date.now() < celebrateUntil
      ? h('div', { class: 'banner' }, t('signedIn'))
      : null));

    patch(parts.who, [item.username, profile], () => h('div', { class: 'who' },
      h('div', {},
        h('h1', {}, profile.name || item.username),
        h('p', { class: 'muted' }, [profile.className, profile.school].filter(Boolean).join(' · '))),
      DEMO ? null : h('button', { type: 'button', class: 'ghost', onclick: () => { addingAccount = true; render(); } }, t('addAccount'))));

    parts.accounts.hidden = listed().length < 2;
    patch(parts.accounts, [listed().map((entry) => [entry.username, entry.name, entry.phase, entry.dashboard?.currentRound, entry.dashboard?.tests])],
      () => (listed().length < 2 ? null : accountsCard()));

    patch(parts.stats, [dashboard.currentRound, dashboard.latestRound, totals, rounds.length], () => h('div', { class: 'stats' },
      stat(t('yourRound'), dashboard.currentRound ?? '–'),
      stat(t('completed'), `${totals.done}/${rounds.length}`),
      stat(t('totalScore'), totals.score.toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-GB')),
      stat(t('totalTime'), seconds(totals.time)),
      stat(t('ioeRound'), dashboard.latestRound ?? '–',
        dashboard.latestRound && dashboard.currentRound ? t('behind', dashboard.latestRound - dashboard.currentRound) : '')));

    patch(parts.progress, [totals.done, rounds.length], () => {
      const fill = h('div', {});
      fill.style.width = `${rounds.length ? (totals.done / rounds.length) * 100 : 0}%`;
      return [h('h2', {}, t('progress', totals.done, rounds.length)), h('div', { class: 'progress' }, fill)];
    });

    patch(parts.current, [item.username, item.phase, item.message, dashboard.currentRound, dashboard.tests, state.settings], () => currentRoundCard(item));

    patch(parts.chart, [rounds, chartBy], () => [
      h('div', { class: 'card-head' },
        h('h2', {}, t('chartTitle')),
        h('div', { class: 'chips' },
          chip(chartBy === 'score', t('byScore'), () => { chartBy = 'score'; render(); }),
          chip(chartBy === 'time', t('byTime'), () => { chartBy = 'time'; render(); }))),
      chart(rounds),
    ]);

    const rank = dashboard.rank ?? {};
    patch(parts.ranks, [rank], () => {
      const known = [['rankSchool', rank.school], ['rankWard', rank.ward], ['rankProvince', rank.province], ['rankNation', rank.nation]]
        .filter(([, value]) => value > 0);
      return known.length
        ? [h('h2', {}, t('ranks')), h('div', { class: 'stats' }, known.map(([label, value]) => stat(t(label), `#${value}`)))]
        : null;
    });

    patch(parts.rounds, [rounds, roundFilter], () => roundsCard(rounds));

    const text = state.logs.join('\n');
    if (logBox.textContent !== text) {
      logBox.textContent = text;
      logBox.scrollTop = logBox.scrollHeight;
    }
  };
}

/* ---------- shell ---------- */

let update = () => {};

function drawChrome() {
  document.documentElement.lang = lang;
  $('unofficial').textContent = t('unofficial');
  $('langButton').textContent = lang === 'vi' ? 'EN' : 'VI';
  $('settingsButton').hidden = DEMO;
  const signedIn = state?.accounts.filter((entry) => entry.dashboard) ?? [];
  const picker = $('accountSelect');
  picker.hidden = signedIn.length < 2;
  patch(picker, signedIn.map((entry) => [entry.username, entry.name]),
    () => signedIn.map((entry) => h('option', { value: entry.username }, entry.name || entry.username)));
  if (!picker.hidden) picker.value = currentAccount()?.username ?? '';
}

function render() {
  if (!state) return;
  const waiting = account(pending);
  if (waiting?.phase === 'signed-in' && waiting.dashboard) {
    select(pending);
    pending = '';
    addingAccount = false;
    celebrateUntil = Date.now() + 8000;
    toast(t('signedIn'));
  }
  drawChrome();
  const next = `${addingAccount || !currentAccount() ? 'login' : 'dashboard'}:${lang}`;
  if (next !== view) {
    view = next;
    update = next.startsWith('login') ? buildLogin() : buildDashboardView();
  }
  update();
}

async function poll() {
  if (DEMO) {
    state = demoState;
    render();
    return;
  }
  try {
    const res = await fetch('/api/state');
    if (!res.ok) throw new Error(String(res.status));
    state = await res.json();
    render();
  } catch {
    toast(t('offline'));
  }
}

function openSettings() {
  const { settings } = state;
  const dialog = $('settingsDialog');
  const key = h('input', { type: 'password', autocomplete: 'off', placeholder: settings.hasKey ? t('keySaved') : 'gsk_…' });
  const chatModel = h('input', { type: 'text', value: settings.chatModel });
  const visionModel = h('input', { type: 'text', value: settings.visionModel });
  const sttModel = h('input', { type: 'text', value: settings.sttModel });
  const delayMin = h('input', { type: 'number', min: 1, max: 30, value: settings.delayMin });
  const delayMax = h('input', { type: 'number', min: 1, max: 30, value: settings.delayMax });
  const save = () => post('/api/settings', {
    groqKey: key.value,
    chatModel: chatModel.value,
    visionModel: visionModel.value,
    sttModel: sttModel.value,
    delayMin: delayMin.value,
    delayMax: delayMax.value,
  });

  dialog.replaceChildren(h('form', {
    onsubmit: async (event) => {
      event.preventDefault();
      if (await save()) {
        dialog.close();
        toast(t('saved'));
      }
    },
  },
  h('h2', {}, t('settings')),
  h('label', {}, t('groqKey'), key),
  h('label', {}, t('chatModel'), chatModel),
  h('label', {}, t('visionModel'), visionModel),
  h('label', {}, t('sttModel'), sttModel),
  h('div', { class: 'pair' }, h('label', {}, t('delayMin'), delayMin), h('label', {}, t('delayMax'), delayMax)),
  h('div', { class: 'actions' },
    h('button', { type: 'submit' }, t('save')),
    h('button', {
      type: 'button',
      class: 'ghost',
      onclick: async () => {
        if ((await save()) && (await post('/api/test-key'))) toast(t('keyWorks'));
      },
    }, t('testKey')),
    h('button', { type: 'button', class: 'quiet', onclick: () => dialog.close() }, t('close')))));
  dialog.showModal();
}

const prefersDark = matchMedia('(prefers-color-scheme: dark)').matches;
document.documentElement.dataset.theme = stored('theme') || (prefersDark ? 'dark' : 'light');

$('themeButton').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  store('theme', next);
});
$('langButton').addEventListener('click', () => {
  lang = lang === 'vi' ? 'en' : 'vi';
  store('lang', lang);
  render();
});
$('settingsButton').addEventListener('click', () => state && openSettings());
$('accountSelect').addEventListener('change', (event) => {
  select(event.target.value);
  render();
});

poll();
if (!DEMO) setInterval(poll, 1500);
