import { GAMES } from './solvers.js';

const SCHEDULE_LOCKED = 3;

const slugOfGame = new Map(Object.entries(GAMES).map(([slug, game]) => [game.gameId, slug]));

// Turns the three IOE replies into what the dashboard shows. Field names are IOE's,
// measured on 2026-12-31: times are seconds, `lstgames[4]` is the optional speaking test.
export function buildDashboard(games, schedule, history) {
  const roundInfo = games?.roundInfoRes ?? {};
  const user = history?.userinfo ?? {};
  const current = roundInfo.bilInfo?.current_round ?? null;

  const best = new Map();
  for (const item of history?.lst ?? []) {
    const seen = best.get(item.Round);
    if (!seen || item.TotalScore > seen.TotalScore
      || (item.TotalScore === seen.TotalScore && item.TotalTime < seen.TotalTime)) {
      best.set(item.Round, item);
    }
  }

  const rounds = (schedule ?? []).map((round) => {
    const result = best.get(round.sortOrder);
    let state = round.status === SCHEDULE_LOCKED ? 'locked' : 'open';
    if (result) state = 'done';
    else if (round.sortOrder === current) state = 'current';
    return {
      n: round.sortOrder,
      opens: round.startDate ?? null,
      state,
      score: result?.TotalScore ?? null,
      time: result?.TotalTime ?? null,
      tries: result?.ExamCount ?? null,
      recorded: result?.ResultDate ?? null,
    };
  });

  // A round that has not opened yet still lists the previous round's tests: show none.
  const locked = (schedule ?? []).find((round) => round.sortOrder === current)?.status === SCHEDULE_LOCKED;
  const tests = (locked ? [] : roundInfo.lstgames ?? [])
    .map((game) => ({
      n: game.orderView,
      gameId: game.gameId,
      slug: slugOfGame.get(game.gameId) ?? null,
      optional: game.orderView > 4,
      attempts: game.LanThi,
      status: game.Status,
      score: game.mark,
      time: game.totalTime,
    }))
    .sort((a, b) => a.n - b.n);

  const done = rounds.filter((round) => round.state === 'done');
  const total = (key) => done.reduce((sum, round) => sum + (round[key] ?? 0), 0);
  const rank = history?.rank ?? {};

  return {
    profile: {
      name: user.s_tenIOE || user.s_fullname || '',
      className: user.s_class_name || '',
      school: user.s_school_name || '',
    },
    currentRound: current,
    latestRound: (schedule ?? []).find((round) => round.isCurrent)?.sortOrder ?? null,
    tests,
    rounds,
    totals: { done: done.length, score: total('score'), time: total('time') },
    rank: {
      school: rank.School_Rank || 0,
      ward: rank.Village_Rank || 0,
      province: rank.Province_Rank || 0,
      nation: rank.Nation_Rank || 0,
    },
  };
}
