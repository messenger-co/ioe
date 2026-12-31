// Windows puts an idle computer to standby, which cuts the network in the middle of a test.
// A helper process asks it not to, and the request ends with that process.
import { spawn } from 'node:child_process';

// 2147483651 = keep the system and the screen on, until this process ends.
const SCRIPT = [
  "$ErrorActionPreference = 'Stop'",
  "$power = Add-Type -Name Power -Namespace Ioe -PassThru -MemberDefinition '[System.Runtime.InteropServices.DllImport(\"kernel32.dll\")] public static extern uint SetThreadExecutionState(uint flags);'",
  'if ($power::SetThreadExecutionState(2147483651) -eq 0) { exit 1 }',
  '[void][Console]::In.ReadLine()',
].join('; ');

let holder = null;

export function keepAwake(on) {
  if (process.platform !== 'win32') return null;
  if (on && !holder) {
    const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', SCRIPT], {
      stdio: ['pipe', 'ignore', 'ignore'],
      windowsHide: true,
    });
    const gone = () => {
      if (holder === child) holder = null;
    };
    child.on('error', gone);
    child.on('exit', gone);
    child.stdin.on('error', () => {});
    holder = child;
  } else if (!on && holder) {
    holder.stdin.end();
    holder = null;
  }
  return holder;
}
