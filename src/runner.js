import { GAMES, solveExam, toSubmitItem } from './solvers.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// How long a whole test should take, picked inside the range set for its question type.
export function testSeconds(timing, exam, random = Math.random) {
  const [min, max] = timing[exam.questions[0]?.type] ?? timing.other;
  return min + random() * Math.max(0, max - min);
}

export async function submitExam(ioe, ticket, exam, answers, { settings, log, progress = () => {} }) {
  const mode = GAMES[exam.slug].submit;
  const budget = testSeconds(settings.timing, exam) * 1000;
  // A passage with ten gaps takes as long as ten questions.
  const weight = (entry) => entry.q.blanks ?? 1;
  const units = answers.reduce((sum, entry) => sum + weight(entry), 0);

  const started = await ioe.start(ticket);
  if (!started.ok) throw new Error(`startgame refused: ${started.message}`);
  const startedAt = Date.now();

  const items = [];
  const confirmed = [];
  let broken = '';
  for (const entry of answers) {
    const { q, ans, source } = entry;
    await sleep((budget * weight(entry)) / units);
    const item = toSubmitItem(q, ans);
    if (mode === 'check') {
      try {
        const reply = await ioe.check(ticket, item);
        if (!reply.ok) throw new Error(reply.message);
        if (reply.point >= q.point) confirmed.push({ q, ans });
        log(`q${q.id} [${source}] ${ans} -> ${reply.point}/${q.point}`);
      } catch (error) {
        broken = `AnswerCheck failed on question ${q.id}: ${error.message}`;
        break;
      }
    } else {
      log(`q${q.id} [${source}] ${ans}`);
    }
    items.push(item);
    progress({ answered: items.length, total: answers.length });
  }

  // A started test is always submitted, even after an error, with what was answered.
  const finish = () => ioe.finish(ticket, items, Math.round((Date.now() - startedAt) / 1000));
  let end;
  try {
    end = await finish();
  } catch {
    await sleep(3000); // the request never got an answer: one more try
    end = await finish();
  }
  if (!end.ok) throw new Error(`finishgame failed: ${end.message}. the test was started but NOT submitted`);
  // The full marks come from the questions: finishgame's "totalPoint" is the points earned.
  const total = answers.reduce((sum, { q }) => sum + q.point, 0);
  // Without a pass flag, any points count.
  const passed = end.isPass === null ? end.point > 0 : end.isPass === 1;
  log(`submitted: ${end.point}/${total} ${passed ? 'pass' : 'not passed'}`);
  if (mode === 'bulk' && end.point === total) confirmed.push(...answers);
  return { point: end.point, total, passed, confirmed, broken };
}

// IOE's round list says 2 for a passed test. Any other one can be played (again), and IOE lets
// a round be recorded only when all four are passed.
const PASSED = 2;
const TRIES = 2; // per test and run
const open = (tests) => tests.filter((test) => test.n <= 4 && test.status !== PASSED);

const notOpenYet = ({ round, opens }) =>
  `round ${round} is not open yet${opens ? `, it opens on ${new Date(opens).toLocaleDateString('en-GB')}` : ''}`;

// Runs the 4 tests of the current round, then records and repeats if asked to.
export async function runRounds({ ioe, settings, bank, groq, log, stopRequested, learn, dump, progress }) {
  for (let done = 0; done < settings.roundsPerRun; done += 1) {
    let state = await ioe.round();
    if (state.open === false) return { message: notOpenYet(state) };
    log(`round ${state.round}`);
    progress.round(state.round, state.tests.filter((test) => test.n <= 4));

    for (const test of open(state.tests)) {
      for (let attempt = 1; ; attempt += 1) {
        if (stopRequested()) return { stopped: true, message: 'stopped' };
        progress.test(test.n, { state: 'solving' });
        try {
          const { exam, ticket } = await ioe.openExam(test, state.round);
          log(`test ${test.n}: ${exam.slug}`);
          let answers;
          try {
            answers = await solveExam(exam, { bank, groq });
          } catch (error) {
            // Keep the exam, so the question that could not be solved can be looked at.
            log(`exam saved to ${dump(exam)}`);
            throw error;
          }
          if (stopRequested()) {
            progress.test(test.n, { state: 'todo' });
            return { stopped: true, message: 'stopped' };
          }
          progress.test(test.n, { state: 'answering', answered: 0, total: answers.length });
          const result = await submitExam(ioe, ticket, exam, answers, {
            settings,
            log,
            progress: (step) => progress.test(test.n, step),
          });
          learn(result.confirmed);
          if (result.broken) throw new Error(result.broken);
          if (result.passed) {
            progress.test(test.n, { state: 'done', score: result.point });
            break;
          }
          // Keep what was answered too, to see what went wrong.
          log(`exam saved to ${dump({ ...exam, given: answers.map(({ q, ans }) => ({ id: q.id, ans })) })}`);
          if (attempt >= TRIES) throw new Error(`test ${test.n} not passed in ${TRIES} tries, stopping`);
          log(`test ${test.n} not passed, trying once more`);
        } catch (error) {
          progress.test(test.n, { state: 'failed' });
          throw error;
        }
      }
    }

    state = await ioe.round();
    progress.round(state.round, state.tests.filter((test) => test.n <= 4));
    const score = state.tests.filter((test) => test.n <= 4).reduce((sum, test) => sum + test.score, 0);
    if (open(state.tests).length) throw new Error(`round ${state.round}: ioe still shows a test as not done`);
    if (!settings.autoRecord) return { message: `round ${state.round} done, ${score} points. not recorded` };
    if (stopRequested()) return { stopped: true, message: 'stopped before recording' };

    const { round } = state;
    await ioe.record();
    log(`round ${round} recorded, ${score} points`);
    state = await ioe.round();
    if (state.open === false) return { message: `round ${round} recorded. ${notOpenYet(state)}` };
    if (state.round === round) return { message: `round ${round} recorded. no next round is open` };
  }
  return { message: 'finished the rounds set for one run' };
}
