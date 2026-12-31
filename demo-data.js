// Made-up numbers for the public demo page. Nothing here comes from a real account.
const DONE = 17;
const CURRENT = 18;
const LATEST = 20;

const rounds = Array.from({ length: 35 }, (_, i) => {
  const n = i + 1;
  const done = n <= DONE;
  const opens = new Date(Date.UTC(2026, 7, 15 + i * 7)).toISOString();
  let state = n > LATEST ? 'locked' : 'open';
  if (done) state = 'done';
  else if (n === CURRENT) state = 'current';
  return {
    n,
    opens,
    state,
    score: done ? 360 - ((n * 7) % 6) * 10 : null,
    time: done ? 70 + ((n * 37) % 110) : null,
    tries: done ? 1 : null,
    recorded: done ? opens : null,
  };
});

const done = rounds.filter((round) => round.state === 'done');

const secondStudent = {
  username: 'demo2',
  name: 'Second Student',
  saved: true,
  phase: 'signed-in',
  step: '',
  message: '',
  dashboard: {
    profile: { name: 'Second Student', className: '8B (demo)', school: 'Demo school' },
    currentRound: 5,
    latestRound: LATEST,
    tests: [1, 2, 3, 4].map((n) => ({ n, slug: 'ghep-cap', optional: false, attempts: 0, score: 0, time: 0 })),
    rounds: rounds.map((round) => (round.n < 5 ? round : {
      ...round,
      state: round.n === 5 ? 'current' : round.n > LATEST ? 'locked' : 'open',
      score: null,
      time: null,
      tries: null,
      recorded: null,
    })),
    totals: {
      done: 4,
      score: done.slice(0, 4).reduce((sum, round) => sum + round.score, 0),
      time: done.slice(0, 4).reduce((sum, round) => sum + round.time, 0),
    },
    rank: { school: 0, ward: 0, province: 0, nation: 0 },
  },
};

export const demoState = {
  settings: {
    hasKey: true,
    chatModel: 'openai/gpt-oss-120b',
    visionModel: 'qwen/qwen3.8-27b',
    sttModel: 'whisper-large-v3',
    delayMin: 3,
    delayMax: 7,
    autoRecord: false,
    maxRounds: 1,
  },
  accounts: [{
    username: 'demo',
    name: 'Demo Student',
    saved: true,
    phase: 'signed-in',
    step: '',
    message: '',
    dashboard: {
      profile: { name: 'Demo Student', className: '8A (demo)', school: 'Demo school' },
      currentRound: CURRENT,
      latestRound: LATEST,
      tests: [
        { n: 1, slug: 'chim-hai-tao', optional: false, attempts: 1, score: 100, time: 26 },
        { n: 2, slug: 'hanh-tinh-tim', optional: false, attempts: 0, score: 0, time: 0 },
        { n: 3, slug: 'ghep-cap', optional: false, attempts: 0, score: 0, time: 0 },
        { n: 4, slug: 'don-rac-bai-bien', optional: false, attempts: 0, score: 0, time: 0 },
        { n: 5, slug: null, optional: true, attempts: 0, score: 0, time: 0 },
      ],
      rounds,
      totals: {
        done: done.length,
        score: done.reduce((sum, round) => sum + round.score, 0),
        time: done.reduce((sum, round) => sum + round.time, 0),
      },
      rank: { school: 0, ward: 0, province: 0, nation: 0 },
    },
  }, secondStudent],
  banked: 30,
  logs: ['09:00:00 demo: SIGNED IN!', '09:00:05 demo: round 18'],
};
