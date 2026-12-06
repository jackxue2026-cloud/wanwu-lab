// 万物原理馆 local server: node server/index.js [--open]
//   PORT  port to use (default 8080; if 8080 is taken by another program, 8081-8090 are tried)
//   HOST  address to listen on (default: this computer only; 0.0.0.0 lets other devices on the Wi-Fi in)
//   --open  open the hall in the default browser once the server is up
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadEnv } from './env.js';
import { createApp, APP_ID, isLocalName } from './app.js';
import { browserHost, openBrowser } from './open-browser.js';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
loadEnv(path.join(ROOT, '.env'));
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

const OPEN = process.argv.includes('--open');
const HOST = (process.env.HOST || '').trim();
const LOCAL_ONLY = !HOST || isLocalName(HOST);
const PORT_SET = Boolean((process.env.PORT || '').trim());
const PORT = PORT_SET ? Number(process.env.PORT) : 8080;

// if the window is closed while we still print, writing fails: ignore that rather than crash
process.stdout.on('error', () => {});
process.stderr.on('error', () => {});

const say = (...lines) => console.log(lines.map((l) => '  ' + l).join('\n'));
function quit(code, ...lines) {
  console.log('');
  say(...lines);
  console.log('');
  process.exit(code);
}

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) quit(1, `端口设置不对：PORT=${process.env.PORT}`, '请填 1 到 65535 之间的整数，比如 8080。');

const handler = createApp({
  publicDir: path.join(ROOT, 'public'),
  dataDir: path.join(ROOT, 'data'),
  allowAnyHost: !LOCAL_ONLY,
  version: pkg.version,
});

// listen on one address; resolves with the server, or rejects with the error (EADDRINUSE, ...)
function listen(port, host) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(handler);
    server.once('error', reject);
    server.listen({ port, host }, () => {
      server.off('error', reject);
      resolve(server);
    });
  });
}

// by default only this computer can connect: IPv4 127.0.0.1, plus IPv6 ::1 where the system has it
async function start(port) {
  if (!LOCAL_ONLY) return [await listen(port, HOST)];
  const servers = [await listen(port, '127.0.0.1')];
  try {
    servers.push(await listen(port, '::1'));
  } catch (e) {
    if (e.code === 'EADDRINUSE') {
      servers[0].close();
      throw e;
    }
  }
  return servers;
}

// is a 万物原理馆 server already answering on this port?
function ours(port) {
  return new Promise((resolve) => {
    const req = http.get({ host: '127.0.0.1', port, path: '/api/health', timeout: 1500 }, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => {
        try {
          resolve(JSON.parse(body).app === APP_ID);
        } catch {
          resolve(false);
        }
      });
    });
    req.on('timeout', () => req.destroy());
    req.on('error', () => resolve(false));
  });
}

const addr = (port) => `http://${browserHost()}:${port}`;

async function main() {
  let port = PORT;
  let servers;
  try {
    servers = await start(port);
  } catch (e) {
    if (e.code === 'EACCES') quit(1, `没有权限使用端口 ${port}。`, '请换一个 1024 以上的端口，比如 8080。');
    if (e.code !== 'EADDRINUSE') throw e;
    if (await ours(port)) {
      if (OPEN) await openBrowser(addr(port));
      quit(0, '万物原理馆已经在运行了，不用再开一次。', `已经帮你在浏览器里打开：${addr(port)}`, '这个窗口可以关掉。');
    }
    if (PORT_SET) quit(1, `端口 ${port} 被别的程序占用了。`, '请换一个端口号再试，比如 8081。');
    for (let p = 8081; p <= 8090; p++) {
      try {
        servers = await start(p);
        port = p;
        break;
      } catch (e2) {
        if (e2.code !== 'EADDRINUSE') throw e2;
        if (await ours(p)) {
          if (OPEN) await openBrowser(addr(p));
          quit(0, '万物原理馆已经在运行了，不用再开一次。', `已经帮你在浏览器里打开：${addr(p)}`, '这个窗口可以关掉。');
        }
      }
    }
    if (!servers) quit(1, '端口 8080 到 8090 都被别的程序占用了。', '请先关掉一些程序，或者重启电脑后再试。');
    say('', `提示：8080 端口被别的程序占用了，这次改用 ${port} 端口。`);
  }

  const url = addr(port);
  console.log('');
  say('万物原理馆已经启动了。', '', `在浏览器里打开：${url}`);
  if (browserHost() !== 'localhost') say(`如果打不开，就试试：http://localhost:${port}`);
  if (!LOCAL_ONLY) say(`同一个 Wi-Fi 里的设备也能访问（监听 ${HOST}）。`);
  say('', '要关闭：直接关掉这个窗口，或者在这里按 Ctrl+C。');
  console.log('');

  if (OPEN && !(await openBrowser(url))) say('没能自动打开浏览器，请手动把上面的地址复制到浏览器里。', '');

  let closing = false;
  const stop = () => {
    if (closing) return;
    closing = true;
    say('', '万物原理馆已关闭，可以关掉这个窗口了。');
    for (const s of servers) s.close();
    setTimeout(() => process.exit(0), 300).unref();
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  process.on('SIGHUP', stop);
}

main().catch((e) => quit(1, '启动失败了：' + (e && e.message ? e.message : e)));
