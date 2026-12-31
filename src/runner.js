import { ROUND_URL } from './account.js';
import { clickRecord, clickStart, confirmDialog, gameCall, readExam, scanRound } from './page.js';
import { GAMES, Unsupported, solveExam, toSubmitItem } from './solvers.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const pickDelayMs = ({ delayMin, delayMax }, random = Math.random) =>
  Math.round((delayMin + random() * Math.max(0, delayMax - delayMin)) * 1000);

async function waitFor(label, probe, ms = 45_000) {
  const end = Date.now() + ms;
  let last;
  while (Date.now() < end) {
    try {
      const value = await probe();
      if (value) return value;
    } catch (error) {
      if (error.message === 'browser closed') throw error;
      last = error;
    }
    await sleep(700);
  }
  throw new Error(`timed out waiting for ${label}${last ? `: ${last.message}` : ''}`);
}

async function loadRound(page) {
  await page.goto(ROUND_URL);
  let loginSince = 0;
  return waitFor('the tự luyện page', async () => {
    const scan = await page.run(scanRound);
    if (scan.needsLogin) {
      loginSince ||= Date.now();
      return Date.now() - loginSince > 10_000 ? scan : null;
    }
    loginSince = 0;
    return scan.tests.length === 4 && scan.round ? scan : null;
  });
}

async function openRound(account) {
  let state = await loadRound(account.page);
  if (state.needsLogin) {
    await account.signIn();
    await account.page.show('normal');
    state = await loadRound(account.page);
  }
  if (state.needsLogin) throw new Error('not signed in. sign in again');
  // Rows can render before their numbers arrive.
  await sleep(2500);
  return account.page.run(scanRound);
}

async function enterTest(page, n) {
  if (!(await page.run(clickStart, n))) throw new Error(`no start button for test ${n}`);
  await waitFor('the exam warning', () => page.run(confirmDialog, 'thi sai luật'));
  return waitFor(`test ${n} to load`, () => page.run(readExam), 60_000);
}

export async function submitExam(page, exam, answers, { settings, log }) {
  const mode = GAMES[exam.slug].submit;
  const started = await page.run(gameCall, 'start');
  if (!started.ok) throw new Error(`startgame refused: ${started.message}`);
  const startedAt = Date.now();

  const items = [];
  const confirmed = [];
  let broken = '';
  for (const { q, ans, source } of answers) {
    // A passage with ten gaps takes as long as ten questions.
    await sleep(pickDelayMs(settings) * (q.blanks ?? 1));
    const item = toSubmitItem(q, ans);
    if (mode === 'check') {
      const reply = await page.run(gameCall, 'check', item);
      if (!reply.ok) {
        broken = `AnswerCheck failed on question ${q.id}: ${reply.message}`;
        break;
      }
      if (reply.point >= q.point) confirmed.push({ q, ans });
      log(`q${q.id} [${source}] ${ans} -> ${reply.point}/${q.point}`);
    } else {
      log(`q${q.id} [${source}] ${ans}`);
    }
    items.push(item);
  }

  // A started test is always submitted, even after an error, with what was answered.
  const finish = () => page.run(gameCall, 'finish', items, Math.round((Date.now() - startedAt) / 1000));
  let end = await finish();
  if (!end.ok && end.offline) {
    await sleep(3000);
    end = await finish();
  }
  if (!end.ok) throw new Error(`finishgame failed: ${end.message}. the test was started but NOT submitted`);
  const total = end.total ?? exam.totalPoint;
  // Without a pass flag, any points count; the round page is checked right after anyway.
  const passed = end.isPass === null ? end.point > 0 : end.isPass === 1;
  log(`submitted: ${end.point}/${total} ${passed ? 'pass' : 'not passed'}`);
  if (mode === 'bulk' && end.point === total) confirmed.push(...answers);
  return { ...end, passed, confirmed, broken };
}

async function runRounds({ account, settings, bank, groq, log, stopRequested, learn, dump }) {
  for (let done = 0; done < settings.maxRounds; done += 1) {
    let state = await openRound(account);
    log(`round ${state.round}`);
    for (const n of [1, 2, 3, 4]) {
      if (stopRequested()) return 'stopped';
      if (!state.tests.find((test) => test.n === n)?.canStart) continue;
      const exam = await enterTest(account.page, n);
      const known = GAMES[exam.slug];
      if (known && exam.build !== known.build) {
        log(`warning: ${exam.slug} is build ${exam.build}, mapped on ${known.build}`);
      }
      let answers;
      try {
        answers = await solveExam(exam, { bank, groq });
      } catch (error) {
        if (error instanceof Unsupported) log(`exam saved to ${dump(exam)}`);
        throw error;
      }
      if (stopRequested()) return 'stopped';
      const result = await submitExam(account.page, exam, answers, { settings, log });
      learn(result.confirmed);
      if (result.broken) throw new Error(result.broken);
      if (!result.passed) throw new Error(`test ${n} not passed, stopping so attempts aren't wasted`);
      state = await openRound(account);
      await account.update().catch(() => {});
      if (state.tests.find((test) => test.n === n)?.canStart) {
        throw new Error(`test ${n} still shows open after submitting, stopping`);
      }
    }

    const score = state.tests.reduce((sum, test) => sum + test.score, 0);
    if (state.tests.some((test) => test.canStart || !test.attempts)) {
      return `round ${state.round}: not all 4 tests are done, check the page`;
    }
    if (!settings.autoRecord) return `round ${state.round} done, ${score} points. record it to open the next round`;
    if (!state.canRecord) return `round ${state.round} done, ${score} points. record button is not active`;

    const round = state.round;
    await account.page.run(clickRecord);
    // This warning only appears while the optional test 5 is unfinished.
    await waitFor('the record warning', () => account.page.run(confirmDialog, 'ghi kết quả'), 6000).catch(() => {});
    await sleep(4000);
    state = await openRound(account);
    if (state.round === round) return `round ${round} recorded, ${score} points. no next round opened`;
    log(`round ${round} recorded, ${score} points`);
  }
  return 'round limit reached';
}

export async function runAccount(job) {
  const { account } = job;
  // Make sure there is a signed-in window before touching anything.
  await account.refresh();
  await account.page.show('normal').catch(() => {});
  try {
    return await runRounds(job);
  } finally {
    if (account.page?.alive) {
      await account.update().catch(() => {});
      await account.page.show('minimized').catch(() => {});
    }
  }
}
