import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Kept outside the project so keys and sign-in profiles can never be committed, and
// short so the browser profile stays under the Windows path limit.
export const DATA = process.env.IOE_DATA || join(homedir(), '.ioe-manager');

// Version 1 kept its files in ./data next to the code.
const LEGACY = fileURLToPath(new URL('../data', import.meta.url));

export const DEFAULTS = {
  groqKey: '',
  chatModel: 'openai/gpt-oss-120b',
  visionModel: 'qwen/qwen3.8-27b',
  sttModel: 'whisper-large-v3',
  delayMin: 3,
  delayMax: 7,
  autoRecord: false,
  maxRounds: 1,
  accounts: [],
};

export function load(name, fallback) {
  let file = join(DATA, name);
  if (!existsSync(file) && !process.env.IOE_DATA) file = join(LEGACY, name);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : structuredClone(fallback);
}

export function save(name, value) {
  const file = join(DATA, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(`${file}.tmp`, JSON.stringify(value, null, 2));
  renameSync(`${file}.tmp`, file);
  return file;
}
