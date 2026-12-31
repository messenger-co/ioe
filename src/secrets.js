// Saved passwords are encrypted with Windows DPAPI: only this Windows user can read them.
// The text goes through stdin as base64, so it never shows up in a command line.
import { spawn } from 'node:child_process';

const READ = '$in = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::In.ReadLine()))';
const PROTECT = `${READ}; ConvertFrom-SecureString (ConvertTo-SecureString $in -AsPlainText -Force)`;
const UNPROTECT = `${READ}; $s = ConvertTo-SecureString $in; `
  + '$p = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)); '
  + '[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($p))';

function powershell(script, text) {
  return new Promise((resolve, reject) => {
    const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { windowsHide: true });
    let out = '';
    child.stdout.on('data', (chunk) => { out += chunk; });
    child.on('error', reject);
    child.on('close', (code) => (code === 0 && out.trim()
      ? resolve(out.trim())
      : reject(new Error('windows could not protect or read a saved password'))));
    child.stdin.end(`${Buffer.from(text, 'utf8').toString('base64')}\n`);
  });
}

export const protect = (password) => powershell(PROTECT, password);

export const unprotect = async (secret) => Buffer.from(await powershell(UNPROTECT, secret), 'base64').toString('utf8');
