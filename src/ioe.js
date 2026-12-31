// IOE's practice api. Request shapes were read from the website and each game's own code
// on 2026-12-31; loading an exam this way does not use up an attempt, `start` does.
import { buildDashboard } from './dashboard.js';
import { GAMES } from './solvers.js';

const PRACTICE = 'ioe-service/v3/TuLuyen';
const REPORT = 'ioe-service/v2/report/tuluyen/personal/achievements';
const GAME = 'ioe-service/v2/game';
const ROUND_PAGE = 'https://ioe.vn/hoc-sinh/tu-luyen';
const LOCKED = 3; // schedule status "Chưa mở"

function accept(reply, what) {
  if (reply.code !== 0) throw new Error(`${what} refused: ${reply.message || reply.status}`);
  return reply.data;
}

export function toExam(slug, game) {
  return {
    slug,
    passage: { content: game.Subject?.content ?? '', type: game.Subject?.type ?? 0 },
    totalPoint: game.totalPoint,
    // some games put one list of words next to the questions, for all of them to share
    wordBank: (game.ans ?? []).map((a) => a.ans ?? '').filter(Boolean),
    questions: game.question.map((q) => ({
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

export function createIoe(account) {
  const signedIn = (auth) => auth;

  const readGames = async () => accept(await account.call(`${PRACTICE}/getlistGameAndResultMax`, signedIn), 'round list');
  const readSchedule = async () => accept(await account.call(`${PRACTICE}/getTuLuyenOpenSchedule`, signedIn), 'schedule');

  // Exam calls carry their own token, so signing in again would not help them.
  const examCall = async (name, body) => {
    const reply = await account.call(`${GAME}/${name}`, body, { renew: false });
    return {
      ok: reply.code === 0,
      message: reply.message,
      point: reply.data?.point ?? null,
      total: reply.data?.totalPoint ?? null,
      isPass: reply.data?.isPass ?? null,
    };
  };

  const common = (ticket) => ({ api_key: ticket.apiKey, serviceCode: 'IOE', token: ticket.token, examKey: ticket.examKey });
  const client = (ticket) => ({ IPClient: ticket.filler, deviceId: ticket.filler });

  return {
    async round() {
      const [games, schedule] = await Promise.all([readGames(), readSchedule()]);
      const info = games.roundInfoRes;
      const round = info.bilInfo.current_round;
      // Before a round opens, IOE already counts it as current but still lists the last one's tests.
      const planned = schedule.find((item) => item.sortOrder === round);
      return {
        round,
        open: planned?.status !== LOCKED,
        opens: planned?.startDate ?? null,
        tests: info.lstgames
          .map((game) => ({
            n: game.orderView,
            gameId: game.gameId,
            idExercise: game.idexercise,
            attempts: game.LanThi,
            status: game.Status,
            score: game.mark,
            time: game.totalTime,
          }))
          .sort((a, b) => a.n - b.n),
      };
    },

    async dashboard() {
      const [games, schedule, history] = await Promise.all([
        readGames(),
        readSchedule(),
        account.call(REPORT, signedIn).then((r) => accept(r, 'history')),
      ]);
      return buildDashboard(games, schedule, history);
    },

    // What the website does on "Làm bài", then what the game does while loading.
    async openExam(test, round) {
      const set = accept(await account.call(`${PRACTICE}/setinfo`, (auth) => ({
        ipClient: auth.ipClient,
        deviceId: auth.deviceId,
        sign: auth.sign ?? '',
        deltatime: auth.deltatime ?? 0,
        token: auth.token,
        idExercise: test.idExercise,
        round,
        gameId: test.gameId,
        redirectUrl: ROUND_PAGE,
      })), 'setinfo');

      const link = new URL(set.urlgame);
      const slug = link.pathname.split('/')[2];
      const known = GAMES[slug];
      const apiKey = known?.apiKey ?? 'gameioe';
      const token = link.searchParams.get('token');
      const newer = known?.style === 'v3';
      const body = newer
        ? { api_key: apiKey, gameId: '15', Level: link.searchParams.get('level'), Round: link.searchParams.get('round'), token, deviceId: 'string', sign: 'string' }
        : { api_key: apiKey, serviceCode: 'IOE', token, IPClient: '', deviceId: '' };
      const data = accept(await account.call(`${GAME}/getinfo`, body, { renew: false }), 'getinfo');
      if (!data?.game?.question?.length) throw new Error('getinfo returned no questions');

      return {
        exam: toExam(slug, data.game),
        ticket: {
          apiKey,
          token: data.token,
          gameId: data.game.gameId,
          examKey: data.game.examKey,
          filler: newer ? 'string' : '',
          timed: newer,
        },
      };
    },

    start: (ticket) => examCall('startgame', { ...common(ticket), gameId: ticket.gameId, ...client(ticket) }),
    check: (ticket, ans) => examCall('answercheck', { ...common(ticket), ans, ...client(ticket) }),
    finish: (ticket, ans, seconds) => examCall('finishgame', {
      ...common(ticket), ans, ...client(ticket), ...(ticket.timed && { totalTime: seconds }),
    }),

    // "Ghi lại kết quả": locks the round, including its speaking test, and opens the next one.
    async record() {
      accept(await account.call(`${PRACTICE}/comfirmresult`, (auth) => ({
        deltatime: auth.deltatime ?? 0,
        deviceId: auth.deviceId,
        ipClient: auth.ipClient,
        sign: auth.sign ?? '',
        token: auth.token,
      })), 'record');
    },
  };
}
