import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

// Kept outside the project so keys and sign-in profiles can never be committed, and
// short so the browser profile stays under the Windows path limit.
export const DATA = process.env.IOE_DATA || join(homedir(), '.ioe-manager');

export const DEFAULTS = {
  groqKeys: [],
  chatModel: 'openai/gpt-oss-120b',
  visionModel: 'qwen/qwen3.8-27b',
  sttModel: 'whisper-large-v3',
  // seconds one whole test takes, by question type
  timing: {
    1: [15, 22], 2: [20, 28], 3: [12, 18], 5: [12, 15], 7: [12, 15], 10: [15, 22], other: [15, 20],
  },
  autoRecord: false,
  roundsPerRun: 1,
  parallel: 1,
  showWindow: false,
  accounts: [], // { username, name, secret, summary }
};

export function load(name, fallback) {
  const file = join(DATA, name);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : structuredClone(fallback);
}

export function loadConfig() {
  const { groqKey, maxRounds, delayMin, delayMax, ...saved } = load('config.json', {});
  const config = { ...structuredClone(DEFAULTS), ...saved };
  config.timing = { ...structuredClone(DEFAULTS.timing), ...saved.timing };
  // version 2 kept one key and a round limit
  if (groqKey && !config.groqKeys.length) config.groqKeys = [groqKey];
  if (maxRounds && !saved.roundsPerRun) config.roundsPerRun = maxRounds;
  config.accounts = config.accounts.filter((account) => account?.username);
  return config;
}

export function save(name, value) {
  const file = join(DATA, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(`${file}.tmp`, JSON.stringify(value, null, 2));
  renameSync(`${file}.tmp`, file);
  return file;
}
