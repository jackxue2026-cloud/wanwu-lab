// Opens a web address in the computer's default browser.
import { spawn } from 'node:child_process';

// Safari cannot reliably open *.localhost addresses without editing /etc/hosts (reported on macOS 26 too),
// so every Mac gets plain localhost. Chrome, Edge and Firefox handle wanwu.localhost on Windows and Linux.
export function browserHost() {
  if (process.platform === 'darwin') return 'localhost';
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
