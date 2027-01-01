// The copy on GitHub Pages only shows the how-to: signing in happens in the app on your PC.
const HOSTED = !['127.0.0.1', 'localhost'].includes(location.hostname);
const GUIDE = 'https://messenger-co.github.io/ioe/guide.html';
const TIMING_TYPES = ['1', '2', '3', '5', '7', '10', 'other'];
const FILTERS = {
  all: () => true,
  running: (a) => ['signing-in', 'running', 'stopping'].includes(a.phase),
  waiting: (a) => a.phase === 'waiting',
  done: (a) => a.phase === 'done',
  errors: (a) => ['error', 'need-password'].includes(a.phase),
  stopped: (a) => a.phase === 'stopped',
};
const BUSY = ['signing-in', 'waiting', 'running', 'stopping'];

const TEXT = {
  en: {
    unofficial: 'unofficial',
    accounts: 'Accounts',
    search: 'Search accounts…',
    filter_all: 'All',
    filter_running: 'Running',
    filter_waiting: 'Waiting',
    filter_done: 'Done',
    filter_errors: 'Errors',
    filter_stopped: 'Stopped',
    selectAll: 'Select all',
    empty: 'No accounts yet. Press “+ Add” and type your IOE username and password.',
    add: '+ Add',
    start: '▶ Start',
    stop: '■ Stop',
    remove: 'Remove',
    removeAsk: (n) => `Remove ${n} account(s)? Their saved sign-in and password on this PC are deleted.`,
    round: (n) => `Round ${n ?? '?'}`,
    meta: (tests, rounds, score) => `${tests}/4 tests · ${rounds} rounds done · ${score} points`,
    notYet: 'not signed in yet',
    'phase_idle': 'idle',
    'phase_ready': 'ready',
    'phase_signing-in': 'signing in',
    'phase_need-password': 'needs password',
    phase_waiting: 'waiting',
    phase_running: 'running',
    phase_stopping: 'stopping',
    phase_done: 'done',
    phase_stopped: 'stopped',
    phase_error: 'error',
    step_browser: 'Getting ready…',
    step_ioe: 'Connecting to IOE…',
    step_typing: 'Signing in…',
    step_waiting: 'Waiting for IOE…',
    step_user: 'IOE needs something from you. Finish it in the window that appeared.',
    retype: 'Enter password',
    progressTitle: 'Round progress (4 tests)',
    tracking: (who, n) => `Tracking: ${who} · round ${n ?? '?'}`,
    test: (n) => `Test ${n}/4`,
    t_todo: 'waiting',
    t_solving: 'thinking…',
    t_answering: (a, b) => `answering ${a}/${b}`,
    t_done: (s) => `done (${s ?? '?'})`,
    t_failed: 'failed',
    pickOne: 'Press Start on an account to see each test here.',
    history: 'All rounds',
    refresh: '↻ Load from IOE',
    chartTitle: 'Score per round',
    colRound: 'Round',
    status: 'Status',
    score: 'Score',
    time: 'Time',
    tries: 'Tries',
    opens: 'Opens',
    recorded: 'Recorded',
    state_done: 'done',
    state_current: 'current',
    state_open: 'open',
    state_locked: 'locked',
    export: 'Export CSV',
    log: 'Details (if something goes wrong)',
    signedIn: 'SIGNED IN! ✅',
    addTitle: 'Add accounts',
    single: 'One account',
    bulk: 'Many at once',
    username: 'IOE username',
    password: 'IOE password',
    show: 'Show',
    hide: 'Hide',
    bulkHint: 'One account per line: username|password',
    keep: 'Save password on this PC (encrypted by Windows)',
    signIn: 'Sign in',
    badLine: (n) => `Line ${n} is not username|password.`,
    nothing: 'Enter a username and password.',
    settings: 'Settings',
    groqKeys: 'Your free Groq key',
    keysSaved: (n) => (n ? `${n} saved. Type to replace.` : 'gsk_…'),
    chatModel: 'Answer model',
    visionModel: 'Picture model',
    sttModel: 'Audio model',
    timing: 'Seconds per test, by question type',
    type_1: 'True / false',
    type_2: 'Fill in and listening',
    type_3: 'Rewrite and passage',
    type_5: 'Sentence order',
    type_7: 'Matching',
    type_10: 'Multiple choice',
    type_other: 'Other',
    autoRecord: 'Record the result when all 4 tests are done',
    lockWarning: 'Recording locks the round, including its optional speaking test.',
    roundsPerRun: 'Rounds per Start (needs recording)',
    parallel: 'Accounts running at once',
    showWindow: 'Show the browser window (for troubleshooting)',
    save: 'Save',
    testKey: 'Test key',
    close: 'Close',
    saved: 'Saved.',
    keyWorks: 'Your key works.',
    help: 'Help',
    howKey: 'How do I get one?',
    advanced: 'Advanced (you can leave these alone)',
    e_limit: (m) => `The free Groq limit is used up. Try again in about ${m} min.`,
    e_key: 'Your Groq key does not work. Paste a new one in ⚙.',
    e_nokey: 'Add your free Groq key in ⚙ first.',
    e_net: 'The internet dropped. Check it and press Start again.',
    e_game: 'This game is not supported yet. The test was not started.',
    e_answer: 'Could not answer a question, so the test was not started. Press Start to try again.',
    e_pass: 'A test was not passed after 2 tries. Press Start to try again.',
    noKey: 'Add your free Groq key first: press ⚙.',
    offline: 'The manager is not running. Start it again with start.bat.',
  },
  vi: {
    unofficial: 'không chính thức',
    accounts: 'Tài khoản',
    search: 'Tìm kiếm tài khoản…',
    filter_all: 'Tất cả',
    filter_running: 'Đang chạy',
    filter_waiting: 'Đang chờ',
    filter_done: 'Hoàn thành',
    filter_errors: 'Gặp lỗi',
    filter_stopped: 'Đã dừng',
    selectAll: 'Chọn tất cả',
    empty: 'Chưa có tài khoản. Bấm “+ Thêm” để đăng nhập.',
    add: '+ Thêm',
    start: '▶ Chạy',
    stop: '■ Dừng',
    remove: 'Xoá',
    removeAsk: (n) => `Xoá ${n} tài khoản? Phiên đăng nhập và mật khẩu đã lưu trên máy này sẽ bị xoá.`,
    round: (n) => `Vòng ${n ?? '?'}`,
    meta: (tests, rounds, score) => `${tests}/4 bài · ${rounds} vòng đã xong · ${score} điểm`,
    notYet: 'chưa đăng nhập',
    'phase_idle': 'đang nghỉ',
    'phase_ready': 'sẵn sàng',
    'phase_signing-in': 'đang đăng nhập',
    'phase_need-password': 'cần mật khẩu',
    phase_waiting: 'đang chờ',
    phase_running: 'đang chạy',
    phase_stopping: 'đang dừng',
    phase_done: 'hoàn thành',
    phase_stopped: 'đã dừng',
    phase_error: 'lỗi',
    step_browser: 'Đang chuẩn bị…',
    step_ioe: 'Đang kết nối IOE…',
    step_typing: 'Đang đăng nhập…',
    step_waiting: 'Đang chờ IOE…',
    step_user: 'IOE cần bạn thao tác. Hãy hoàn tất trong cửa sổ vừa hiện ra.',
    retype: 'Nhập mật khẩu',
    progressTitle: 'Tiến trình trọn vòng (4 bài)',
    tracking: (who, n) => `Theo dõi: ${who} · vòng ${n ?? '?'}`,
    test: (n) => `Bài ${n}/4`,
    t_todo: 'chờ',
    t_solving: 'đang nghĩ…',
    t_answering: (a, b) => `đang trả lời ${a}/${b}`,
    t_done: (s) => `đã xong (${s ?? '?'}đ)`,
    t_failed: 'lỗi',
    pickOne: 'Bấm Chạy ở một tài khoản để xem từng bài tại đây.',
    history: 'Tất cả các vòng',
    refresh: '↻ Tải từ IOE',
    chartTitle: 'Điểm từng vòng',
    colRound: 'Vòng',
    status: 'Trạng thái',
    score: 'Điểm',
    time: 'Thời gian',
    tries: 'Lần thi',
    opens: 'Ngày mở',
    recorded: 'Ngày ghi',
    state_done: 'đã xong',
    state_current: 'hiện tại',
    state_open: 'đang mở',
    state_locked: 'chưa mở',
    export: 'Xuất CSV',
    log: 'Chi tiết (khi có lỗi)',
    signedIn: 'ĐĂNG NHẬP THÀNH CÔNG! ✅',
    addTitle: 'Thêm tài khoản',
    single: 'Một tài khoản',
    bulk: 'Nhập hàng loạt',
    username: 'Tên đăng nhập IOE',
    password: 'Mật khẩu IOE',
    show: 'Hiện',
    hide: 'Ẩn',
    bulkHint: 'Mỗi dòng một tài khoản: tentaikhoan|matkhau',
    keep: 'Lưu mật khẩu trên máy này (Windows mã hoá)',
    signIn: 'Đăng nhập',
    badLine: (n) => `Dòng ${n} không đúng dạng tentaikhoan|matkhau.`,
    nothing: 'Nhập tên đăng nhập và mật khẩu.',
    settings: 'Cài đặt',
    groqKeys: 'Khoá Groq miễn phí của bạn',
    keysSaved: (n) => (n ? `Đã lưu ${n} khoá. Nhập để thay.` : 'gsk_…'),
    chatModel: 'Model trả lời',
    visionModel: 'Model xem ảnh',
    sttModel: 'Model nghe',
    timing: 'Số giây mỗi bài, theo dạng câu hỏi',
    type_1: 'Đúng / sai',
    type_2: 'Điền từ và nghe',
    type_3: 'Viết lại và đoạn văn',
    type_5: 'Sắp xếp câu',
    type_7: 'Nối cặp',
    type_10: 'Trắc nghiệm',
    type_other: 'Khác',
    autoRecord: 'Tự ghi kết quả khi làm đủ 4 bài',
    lockWarning: 'Ghi kết quả sẽ khoá vòng, kể cả bài nói tự chọn.',
    roundsPerRun: 'Số vòng mỗi lần chạy (cần tự ghi kết quả)',
    parallel: 'Số tài khoản chạy cùng lúc',
    showWindow: 'Hiện cửa sổ trình duyệt (khi cần gỡ lỗi)',
    save: 'Lưu',
    testKey: 'Kiểm tra khoá',
    close: 'Đóng',
    saved: 'Đã lưu.',
    keyWorks: 'Khoá dùng được.',
    help: 'Hướng dẫn',
    howKey: 'Lấy khoá ở đâu?',
    advanced: 'Nâng cao (không cần chỉnh)',
    e_limit: (m) => `Hết lượt Groq miễn phí. Thử lại sau khoảng ${m} phút.`,
    e_key: 'Khoá Groq không dùng được. Dán khoá mới trong ⚙.',
    e_nokey: 'Hãy thêm khoá Groq miễn phí trong ⚙.',
    e_net: 'Mất mạng. Kiểm tra mạng rồi bấm Chạy lại.',
    e_game: 'Trò chơi này chưa hỗ trợ. Bài chưa bị bắt đầu.',
    e_answer: 'Có câu chưa trả lời được nên bài chưa bắt đầu. Bấm Chạy để thử lại.',
    e_pass: 'Có bài chưa đạt sau 2 lần. Bấm Chạy để thử lại.',
    noKey: 'Hãy thêm khoá Groq miễn phí trước: bấm ⚙.',
    offline: 'Ứng dụng chưa chạy. Mở lại bằng start.bat.',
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

let lang = stored('lang') || 'vi'; // the audience is Vietnamese, whatever the browser says
const t = (key, ...args) => {
  const value = TEXT[lang][key] ?? TEXT.en[key] ?? key;
  return typeof value === 'function' ? value(...args) : value;
};

const $ = (id) => document.getElementById(id);

// Everyday words for the errors people meet. The details box keeps the exact message.
function friendly(message) {
  const limit = /groq rate limit.*?about (\d+) min/.exec(message);
  if (limit) return t('e_limit', limit[1]);
  const known = [
    [/groq 401|invalid api key/i, 'e_key'],
    [/add your groq key|no groq key/i, 'e_nokey'],
    [/fetch failed|failed to fetch/i, 'e_net'],
    [/is not mapped|is not handled/i, 'e_game'],
    [/no valid answer/i, 'e_answer'],
    [/not passed/i, 'e_pass'],
  ].find(([pattern]) => pattern.test(message));
  return known ? t(known[1]) : message;
}

const guideLink = (part, text) => h('a', { href: `${GUIDE}#${part}`, target: '_blank', rel: 'noopener' }, text);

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

const locale = () => (lang === 'vi' ? 'vi-VN' : 'en-GB');
const day = (iso) => (iso ? new Date(iso).toLocaleDateString(locale()) : '–');
const seconds = (total) => {
  if (total === null || total === undefined) return '–';
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = total % 60;
  if (lang === 'vi') return [hours && `${hours} giờ`, minutes && `${minutes} phút`, `${rest} giây`].filter(Boolean).join(' ');
  return [hours && `${hours}h`, minutes && `${minutes}m`, `${rest}s`].filter(Boolean).join(' ');
};

let state = null;
let filter = 'all';
let query = '';
let tracked = stored('tracked') || '';
let update = () => {};
let builtFor = '';
let previous = new Map();
let toastTimer;
const picked = new Set();

function toast(message) {
  const box = $('toast');
  box.textContent = message;
  box.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('show'), 4500);
}

async function post(path, body = {}) {
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-ioe-manager': '1' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      toast(friendly((await res.json()).error));
      return false;
    }
  } catch {
    toast(t('offline'));
    return false;
  }
  await poll();
  return true;
}

const pill = (kind, text) => h('span', { class: `pill ${kind}` }, text);
const button = (text, onclick, extra = {}) => h('button', { type: 'button', onclick, ...extra }, text);

const phaseKind = (phase) => ({
  ready: 'done', done: 'done', running: 'current', stopping: 'current', 'signing-in': 'current',
  error: 'unmapped', 'need-password': 'unmapped',
}[phase] ?? '');

const title = (account) => account.name || account.username;

// Share of the current round: finished tests plus the answers of the one in progress.
function percent(account) {
  if (account.progress) {
    const units = account.progress.tests.reduce((sum, test) => {
      if (test.state === 'done') return sum + 1;
      return sum + (test.state === 'answering' && test.total ? test.answered / test.total : 0);
    }, 0);
    return Math.round((units / 4) * 100);
  }
  return Math.round(((account.summary?.tests ?? 0) / 4) * 100);
}

function trackedAccount() {
  return state.accounts.find((a) => a.username === tracked)
    ?? state.accounts.find(FILTERS.running)
    ?? state.accounts[0]
    ?? null;
}

const shown = () => state.accounts.filter((a) => FILTERS[filter](a)
  && `${a.username} ${a.name}`.toLowerCase().includes(query.toLowerCase()));

/* ---------- account list ---------- */

function accountCard(account) {
  const busy = BUSY.includes(account.phase);
  const bar = h('div', {});
  const share = percent(account);
  bar.style.width = `${share}%`;
  const { summary } = account;
  return h('div', {
    class: `account${account.username === trackedAccount()?.username ? ' tracked' : ''}`,
    onclick: (event) => {
      if (event.target.closest('button, input')) return;
      tracked = account.username;
      store('tracked', tracked);
      render();
    },
  },
  h('input', {
    type: 'checkbox',
    checked: picked.has(account.username),
    'aria-label': title(account),
    onchange: (event) => {
      if (event.target.checked) picked.add(account.username);
      else picked.delete(account.username);
      render();
    },
  }),
  h('div', { class: 'account-body' },
    h('div', { class: 'account-top' },
      h('strong', {}, title(account)),
      summary?.round ? pill('current', t('round', summary.round)) : null,
      h('span', { class: 'spacer' }),
      pill(phaseKind(account.phase), t(`phase_${account.phase}`))),
    h('div', { class: 'muted small' }, summary
      ? t('meta', summary.tests, summary.roundsDone, summary.score.toLocaleString(locale()))
      : t('notYet')),
    h('div', { class: 'bar-row' }, h('div', { class: 'progress' }, bar), h('span', { class: 'muted small' }, `${share}%`)),
    account.step ? h('div', { class: 'status-line small' }, h('div', { class: 'spinner' }), t(`step_${account.step}`)) : null,
    account.message ? h('div', { class: FILTERS.errors(account) ? 'error-text small' : 'muted small' }, friendly(account.message)) : null,
    h('div', { class: 'actions' },
      busy
        ? button(t('stop'), () => post('/api/stop', { usernames: [account.username] }), { class: 'danger', disabled: !['signing-in', 'waiting', 'running'].includes(account.phase) })
        : button(t('start'), () => post('/api/start', { usernames: [account.username] })),
      account.phase === 'need-password'
        ? button(t('retype'), () => openAdd(account.username), { class: 'ghost' })
        : null)));
}

/* ---------- round progress ---------- */

function testCard(test) {
  const label = test.state === 'answering' ? t('t_answering', test.answered, test.total)
    : test.state === 'done' ? t('t_done', test.score)
      : t(`t_${test.state}`);
  const kind = { done: 'done', failed: 'unmapped', solving: 'current', answering: 'current' }[test.state] ?? '';
  const bar = h('div', {});
  const share = test.state === 'done' ? 1 : test.state === 'answering' && test.total ? test.answered / test.total : 0;
  bar.style.width = `${share * 100}%`;
  return h('div', { class: `test ${test.state}` },
    h('div', { class: 'account-top' }, h('strong', {}, t('test', test.n)), h('span', { class: 'spacer' }), pill(kind, label)),
    h('div', { class: 'progress' }, bar));
}

function progressCard(account) {
  if (!account) return [h('h2', {}, t('progressTitle')), h('p', { class: 'muted' }, t('pickOne'))];
  const round = account.progress?.round ?? account.dashboard?.currentRound ?? account.summary?.round;
  const tests = account.progress?.tests
    ?? (account.dashboard?.tests ?? []).filter((test) => !test.optional)
      .map((test) => ({ n: test.n, state: test.status === 2 ? 'done' : test.attempts ? 'failed' : 'todo', score: test.score }));
  return [
    h('div', { class: 'card-head' },
      h('h2', {}, t('progressTitle')),
      h('span', { class: 'muted small' }, t('tracking', title(account), round))),
    tests.length ? h('div', { class: 'tests' }, tests.map(testCard)) : h('p', { class: 'muted' }, t('pickOne')),
  ];
}

/* ---------- history ---------- */

function chart(rounds) {
  const width = 700;
  const height = 120;
  const slot = width / Math.max(rounds.length, 1);
  const max = Math.max(1, ...rounds.map((r) => r.score ?? 0));
  const bars = rounds.flatMap((round, i) => {
    const tall = round.score === null ? 5 : Math.max(5, Math.round((round.score / max) * (height - 4)));
    let kind = round.score === null ? 'bar empty' : 'bar';
    if (round.state === 'current') kind = 'bar current';
    const label = `${t('colRound')} ${round.n}: ${round.score ?? t(`state_${round.state}`)}`;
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

function historyBody(account) {
  if (!account) return null;
  const refresh = button(t('refresh'), () => post('/api/signin', { usernames: [account.username] }), { class: 'ghost', disabled: BUSY.includes(account.phase) });
  const rounds = account.dashboard?.rounds;
  if (!rounds) return h('div', { class: 'actions' }, refresh);
  const headers = [t('colRound'), t('status'), t('score'), t('time'), t('tries'), t('opens'), t('recorded')];
  return [
    h('div', { class: 'actions' }, refresh, button(t('export'), () => exportCsv(rounds), { class: 'ghost' })),
    chart(rounds),
    h('div', { class: 'table-wrap' }, h('table', {},
      h('thead', {}, h('tr', {}, headers.map((text) => h('th', {}, text)))),
      h('tbody', {}, [...rounds].reverse().map((r) => h('tr', {},
        h('td', {}, String(r.n)),
        h('td', {}, pill(r.state, t(`state_${r.state}`))),
        h('td', {}, r.score === null ? '–' : String(r.score)),
        h('td', {}, seconds(r.time)),
        h('td', {}, r.tries === null ? '–' : String(r.tries)),
        h('td', {}, day(r.opens)),
        h('td', {}, day(r.recorded))))))),
  ];
}

/* ---------- dialogs ---------- */

function openAdd(username = '') {
  const dialog = $('addDialog');
  const user = h('input', { type: 'text', autocomplete: 'off', maxLength: 60, spellcheck: false, value: username });
  const pass = h('input', { type: 'password', autocomplete: 'off', maxLength: 100 });
  const reveal = button(t('show'), () => {
    pass.type = pass.type === 'password' ? 'text' : 'password';
    reveal.textContent = t(pass.type === 'password' ? 'show' : 'hide');
  }, { class: 'ghost' });
  const lines = h('textarea', { rows: 6, spellcheck: false, placeholder: 'hocsinh01|matkhau1\nhocsinh02|matkhau2' });
  const keep = h('input', { type: 'checkbox', checked: true });
  let bulk = false;
  const single = h('div', { class: 'fields' },
    h('label', {}, t('username'), user),
    h('label', {}, t('password'), h('div', { class: 'password-row' }, pass, reveal)));
  const many = h('div', { class: 'fields', hidden: true }, h('label', {}, t('bulkHint'), lines));
  const tab = (text, value) => button(text, () => {
    bulk = value;
    single.hidden = bulk;
    many.hidden = !bulk;
    tabs.replaceChildren(tab(t('single'), false), tab(t('bulk'), true));
  }, { class: bulk === value ? '' : 'ghost' });
  const tabs = h('div', { class: 'chips' });
  tabs.append(tab(t('single'), false), tab(t('bulk'), true));

  dialog.replaceChildren(h('form', {
    onsubmit: async (event) => {
      event.preventDefault();
      let accounts;
      if (bulk) {
        const rows = lines.value.split('\n').map((line) => line.trim()).filter(Boolean);
        const bad = rows.findIndex((line) => !/^[^|]+\|.{6,}$/.test(line));
        if (!rows.length || bad >= 0) return toast(t('badLine', bad + 1 || 1));
        accounts = rows.map((line) => ({ username: line.slice(0, line.indexOf('|')).trim(), password: line.slice(line.indexOf('|') + 1) }));
      } else {
        if (!user.value.trim() || pass.value.length < 6) return toast(t('nothing'));
        accounts = [{ username: user.value.trim(), password: pass.value }];
      }
      if (await post('/api/add', { accounts, save: keep.checked })) {
        dialog.close();
        dialog.replaceChildren();
        tracked = accounts[0].username;
      }
      return undefined;
    },
  },
  h('h2', {}, t('addTitle')),
  tabs, single, many,
  h('label', { class: 'check' }, keep, t('keep')),
  h('div', { class: 'actions' },
    h('button', { type: 'submit' }, t('signIn')),
    button(t('close'), () => dialog.close(), { class: 'quiet' }))));
  dialog.showModal();
  (username ? pass : user).focus();
}

function openSettings() {
  const { settings } = state;
  const dialog = $('settingsDialog');
  const number = (value, min, max) => h('input', { type: 'number', min, max, value });
  const keys = h('textarea', { rows: 3, spellcheck: false, autocomplete: 'off', placeholder: t('keysSaved', settings.keyCount) });
  const chatModel = h('input', { type: 'text', value: settings.chatModel });
  const visionModel = h('input', { type: 'text', value: settings.visionModel });
  const sttModel = h('input', { type: 'text', value: settings.sttModel });
  const timing = Object.fromEntries(TIMING_TYPES.map((type) => [type, settings.timing[type].map((v) => number(v, 5, 600))]));
  const autoRecord = h('input', { type: 'checkbox', checked: settings.autoRecord });
  const showWindow = h('input', { type: 'checkbox', checked: settings.showWindow });
  const rounds = number(settings.roundsPerRun, 1, 35);
  const parallel = number(settings.parallel, 1, 3);

  const save = () => post('/api/settings', {
    groqKeys: keys.value,
    chatModel: chatModel.value,
    visionModel: visionModel.value,
    sttModel: sttModel.value,
    timing: Object.fromEntries(TIMING_TYPES.map((type) => [type, timing[type].map((input) => Number(input.value))])),
    autoRecord: autoRecord.checked,
    showWindow: showWindow.checked,
    roundsPerRun: rounds.value,
    parallel: parallel.value,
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
  h('label', {}, t('groqKeys'), keys),
  guideLink('groq', t('howKey')),
  h('label', { class: 'check' }, autoRecord, t('autoRecord')),
  h('div', { class: 'notice' }, t('lockWarning')),
  h('details', { class: 'advanced' }, h('summary', {}, t('advanced')),
  h('div', { class: 'pair' }, h('label', {}, t('roundsPerRun'), rounds), h('label', {}, t('parallel'), parallel)),
  h('fieldset', {}, h('legend', {}, t('timing')),
    TIMING_TYPES.map((type) => h('div', { class: 'range' }, h('span', {}, t(`type_${type}`)), timing[type][0], h('span', {}, '–'), timing[type][1]))),
  h('label', {}, t('chatModel'), chatModel),
  h('label', {}, t('visionModel'), visionModel),
  h('label', {}, t('sttModel'), sttModel),
  h('label', { class: 'check' }, showWindow, t('showWindow'))),
  h('div', { class: 'actions' },
    h('button', { type: 'submit' }, t('save')),
    button(t('testKey'), async () => {
      if ((await save()) && (await post('/api/test-key'))) toast(t('keyWorks'));
    }, { class: 'ghost' }),
    button(t('close'), () => dialog.close(), { class: 'quiet' }))));
  dialog.showModal();
}

/* ---------- shell ---------- */

function buildManager() {
  const search = h('input', { type: 'text', class: 'search', placeholder: t('search'), value: query, oninput: (event) => { query = event.target.value; render(); } });
  const heading = h('h2', {});
  const chips = h('div', { class: 'chips' });
  const selectRow = h('div', {});
  const list = h('div', {});
  const notice = h('div', {});
  const progress = h('section', { class: 'card' });
  const historyHost = h('div', {});
  const historyBox = h('details', { class: 'card' }, h('summary', {}, t('history')), historyHost);
  const logBox = h('pre', {});
  const log = h('details', { class: 'card' }, h('summary', {}, t('log')), logBox);
  const bar = h('div', { class: 'bottom' });

  $('main').replaceChildren(
    notice,
    h('section', { class: 'card' }, h('div', { class: 'card-head' }, heading, search), chips, selectRow, list),
    progress, historyBox, log, bar);

  return () => {
    const accounts = shown();
    const account = trackedAccount();
    heading.textContent = `${t('accounts')} (${state.accounts.length})`;

    patch(notice, [state.settings.keyCount > 0], () => (state.settings.keyCount ? null : h('div', { class: 'notice' }, t('noKey'), ' ', guideLink('groq', t('howKey')))));

    patch(chips, [filter, Object.values(FILTERS).map((test) => state.accounts.filter(test).length)], () => Object.entries(FILTERS)
      .map(([name, test]) => button(`${t(`filter_${name}`)} (${state.accounts.filter(test).length})`,
        () => { filter = name; render(); }, { class: filter === name ? '' : 'ghost' })));

    const all = accounts.length > 0 && accounts.every((a) => picked.has(a.username));
    patch(selectRow, [all, accounts.length], () => (accounts.length ? h('label', { class: 'check select-all' },
      h('input', {
        type: 'checkbox',
        checked: all,
        onchange: (event) => {
          accounts.forEach((a) => (event.target.checked ? picked.add(a.username) : picked.delete(a.username)));
          render();
        },
      }), t('selectAll')) : null));

    patch(list, [accounts.map(({ dashboard, ...rest }) => rest), [...picked], account?.username], () => (accounts.length
      ? accounts.map(accountCard)
      : h('p', { class: 'muted empty' }, t('empty'))));

    patch(progress, [account && [account.username, account.name, account.progress, account.dashboard?.tests, account.summary]], () => progressCard(account));
    patch(historyHost, [account && [account.username, BUSY.includes(account.phase), account.dashboard?.rounds]], () => historyBody(account));

    const chosen = state.accounts.filter((a) => picked.has(a.username)).map((a) => a.username);
    patch(bar, [chosen], () => [
      button(t('add'), () => openAdd()),
      button(t('start'), () => post('/api/start', { usernames: chosen }), { class: 'ghost', disabled: !chosen.length }),
      button(t('stop'), () => post('/api/stop', { usernames: chosen }), { class: 'ghost', disabled: !chosen.length }),
      button(t('remove'), async () => {
        if (!confirm(t('removeAsk', chosen.length))) return;
        if (await post('/api/remove', { usernames: chosen })) picked.clear();
        render();
      }, { class: 'danger', disabled: !chosen.length }),
    ]);

    const text = state.logs.join('\n');
    if (logBox.textContent !== text) {
      const atEnd = logBox.scrollHeight - logBox.scrollTop - logBox.clientHeight < 40;
      logBox.textContent = text;
      if (atEnd) logBox.scrollTop = logBox.scrollHeight;
    }
  };
}

function drawChrome() {
  document.documentElement.lang = lang;
  $('unofficial').textContent = t('unofficial');
  $('langButton').textContent = lang === 'vi' ? 'EN' : 'VI';
  $('helpLink').textContent = `? ${t('help')}`;
}

function render() {
  drawChrome();
  if (!state) return;
  for (const account of state.accounts) {
    if (previous.get(account.username) === 'signing-in' && account.phase === 'ready') toast(`${title(account)}: ${t('signedIn')}`);
  }
  previous = new Map(state.accounts.map((a) => [a.username, a.phase]));
  if (builtFor !== lang) {
    builtFor = lang;
    update = buildManager();
  }
  update();
}

async function poll() {
  try {
    const res = await fetch('/api/state');
    if (!res.ok) throw new Error(String(res.status));
    state = await res.json();
    render();
  } catch {
    toast(t('offline'));
  }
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

if (HOSTED) {
  location.replace('guide.html');
} else {
  poll();
  setInterval(poll, 1500);
}
