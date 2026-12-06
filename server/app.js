// The request handler: the pages in public/ plus a small JSON API under /api/.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { badgeStore, checkSections } from './badges.js';

export const APP_ID = 'wanwu-lab';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
};

const MAX_BODY = 256 * 1024;

// names a browser on this computer uses for this server: localhost, anything.localhost, 127.x.x.x and [::1]
export function isLocalName(hostname) {
  const h = String(hostname || '').toLowerCase().replace(/\.$/, '');
  return h === 'localhost' || h.endsWith('.localhost') || /^127(\.\d{1,3}){3}$/.test(h) || h === '[::1]' || h === '::1';
}
const hostOf = (hostHeader) => String(hostHeader || '').replace(/:\d+$/, '');

function send(res, status, body, headers = {}) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body));
  res.writeHead(status, { 'Content-Length': buf.length, ...headers });
  res.end(res.req.method === 'HEAD' ? undefined : buf);
}
const json = (res, status, data, headers = {}) =>
  send(res, status, JSON.stringify(data, null, 2) + '\n', { 'Content-Type': TYPES['.json'], 'Cache-Control': 'no-store', ...headers });
const page = (res, status, title, text) =>
  send(res, status, `<!DOCTYPE html><meta charset="utf-8"><title>${title}</title><body style="font:16px/1.6 system-ui,sans-serif;padding:40px;color:#222"><h1 style="font-size:22px">${title}</h1><p>${text}</p><p><a href="/">回到万物原理馆首页</a></p>`,
    { 'Content-Type': TYPES['.html'] });

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error('too large'), { status: 413 }));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

export function createApp({ publicDir, dataDir, allowAnyHost = false, version = '0.0.0' }) {
  const root = path.resolve(publicDir);
  const badges = badgeStore(dataDir);
  const started = Date.now();

  async function api(req, res, pathname) {
    if (pathname === '/api/health') {
      if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'method_not_allowed' }, { Allow: 'GET, HEAD' });
      return json(res, 200, { ok: true, app: APP_ID, version, node: process.version, uptime: Math.round((Date.now() - started) / 1000) });
    }

    if (pathname === '/api/tts') {
      // placeholder: later this will turn text into speech with Azure Speech (key and region from .env)
      return json(res, 501, {
        error: 'not_implemented',
        message: '配音接口还没接上 Azure 语音服务，现在用的是事先生成好的配音。',
        azureConfigured: Boolean(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION),
      });
    }

    if (pathname === '/api/badges') {
      if (req.method === 'GET' || req.method === 'HEAD') return json(res, 200, await badges.read());
      if (req.method !== 'POST') return json(res, 405, { error: 'method_not_allowed' }, { Allow: 'GET, HEAD, POST' });
      // only pages served from this computer may write, and only as JSON (other sites cannot send that without asking first)
      const origin = req.headers.origin;
      if (origin) {
        let ok = false;
        try {
          const o = new URL(origin);
          ok = isLocalName(o.hostname) || (allowAnyHost && o.host === req.headers.host);
        } catch {}
        if (!ok) return json(res, 403, { error: 'forbidden', message: '只接受本机页面的请求。' });
      }
      if (!/^application\/json\b/i.test(req.headers['content-type'] || ''))
        return json(res, 415, { error: 'unsupported_media_type', message: '请用 Content-Type: application/json 发送。' });
      let body;
      try {
        body = JSON.parse(await readBody(req));
      } catch (e) {
        if (e.status === 413) return json(res, 413, { error: 'too_large', message: `内容太大了，最多 ${MAX_BODY / 1024} KB。` });
        return json(res, 400, { error: 'bad_json', message: '内容不是合法的 JSON。' });
      }
      const problem = checkSections(body);
      if (problem) return json(res, 400, { error: 'bad_request', message: problem });
      return json(res, 200, await badges.update(body.sections));
    }

    return json(res, 404, { error: 'not_found', message: '没有这个接口。' });
  }

  async function file(req, res, pathname) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, '', { Allow: 'GET, HEAD' });
    // no hidden files or folders (.env, .git ...), and nothing outside public/
    if (pathname.includes('\0') || pathname.split('/').some((p) => p.startsWith('.'))) return page(res, 404, '找不到这个页面', '地址可能输错了。');
    const target = path.resolve(root, '.' + pathname);
    if (target !== root && !target.startsWith(root + path.sep)) return page(res, 404, '找不到这个页面', '地址可能输错了。');
    let st;
    try {
      st = await fsp.stat(target);
    } catch {
      return page(res, 404, '找不到这个页面', '地址可能输错了。');
    }
    let filePath = target;
    if (st.isDirectory()) {
      // a folder needs its trailing slash, or the page's relative links would point one level too high
      if (!pathname.endsWith('/')) {
        const u = new URL(req.url, 'http://x');
        return send(res, 301, '', { Location: pathname + '/' + u.search });
      }
      filePath = path.join(target, 'index.html');
      try {
        st = await fsp.stat(filePath);
      } catch {
        return page(res, 404, '找不到这个页面', '这个文件夹里没有页面。');
      }
    }
    if (!st.isFile()) return page(res, 404, '找不到这个页面', '地址可能输错了。');
    const etag = `W/"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`;
    const headers = {
      'Content-Type': TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      ETag: etag,
      'Last-Modified': st.mtime.toUTCString(),
    };
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, headers);
      return res.end();
    }
    res.writeHead(200, { ...headers, 'Content-Length': st.size });
    if (req.method === 'HEAD') return res.end();
    const stream = fs.createReadStream(filePath);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  }

  return async function handle(req, res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    try {
      // when only this computer can reach the server, refuse requests addressed to any other name
      // (stops a web page from reaching it through a look-alike domain)
      if (!allowAnyHost && !isLocalName(hostOf(req.headers.host)))
        return page(res, 403, '不能这样访问', '请在本机浏览器里打开 http://wanwu.localhost:8080 或 http://localhost:8080 。');
      let pathname;
      try {
        pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      } catch {
        return page(res, 400, '地址有问题', '地址里有无法识别的字符。');
      }
      if (pathname === '/api' || pathname.startsWith('/api/')) return await api(req, res, pathname);
      return await file(req, res, pathname);
    } catch (e) {
      console.error('出错了：', e);
      if (!res.headersSent) json(res, 500, { error: 'server_error', message: '服务器出错了。' });
      else res.destroy();
    }
  };
}
