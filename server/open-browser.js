// Opens a web address in the computer's default browser.
import { spawn } from 'node:child_process';
import os from 'node:os';

// Safari on macOS before 26 (Darwin 25) cannot open *.localhost addresses unless /etc/hosts is edited,
// so older Macs get plain localhost. Chrome, Edge and Firefox handle wanwu.localhost everywhere.
export function browserHost() {
  if (process.platform === 'darwin' && parseInt(os.release(), 10) < 25) return 'localhost';
  return 'wanwu.localhost';
}

export function openBrowser(url) {
  let cmd;
  let args;
  const opts = { stdio: 'ignore', detached: true };
  if (process.platform === 'win32') {
    cmd = 'cmd';
    // cmd /s strips the outer pair of quotes, leaving: start "" "http://..."
    args = ['/d', '/s', '/c', `"start "" "${url}""`];
    Object.assign(opts, { windowsVerbatimArguments: true, windowsHide: true });
  } else if (process.platform === 'darwin') {
    cmd = 'open';
    args = [url];
  } else {
    cmd = 'xdg-open';
    args = [url];
  }
  return new Promise((resolve) => {
    try {
      const child = spawn(cmd, args, opts);
      child.on('error', () => resolve(false));
      child.on('spawn', () => {
        child.unref();
        resolve(true);
      });
    } catch {
      resolve(false);
    }
  });
}
