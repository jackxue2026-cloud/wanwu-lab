// npm test — checks the server's pages and API on a random port, with a throwaway data folder.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../server/app.js';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
let server;
let base;
let dataDir;

before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wanwu-test-'));
  server = http.createServer(createApp({ publicDir: path.join(ROOT, 'public'), dataDir, version: 'test' }));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

// a raw request, so the Host header can be set freely
function req(method, p, { headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const r = http.request(base + p, { method, headers }, (res) => {
      let text = '';
      res.on('data', (c) => (text += c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
    });
    r.on('error', reject);
    if (body) r.write(body);
    r.end();
  });
}

test('every page opens', async () => {
  for (const p of ['/', '/bike/', '/gen/', '/sub/']) {
    const r = await req('GET', p);
    assert.equal(r.status, 200, p);
    assert.match(r.headers['content-type'], /text\/html/);
    assert.match(r.text, /万物原理馆/);
  }
});

test('the hub links to every exhibit folder', async () => {
  const core = (await req('GET', '/core/core.js')).text;
  for (const id of ['bike', 'gen', 'sub']) {
    assert.match(core, new RegExp(`href:'${id}/index.html'`));
    assert.equal((await req('GET', `/${id}/index.html`)).status, 200);
  }
});

test('a folder without its trailing slash is redirected', async () => {
  const r = await req('GET', '/sub?x=1');
  assert.equal(r.status, 301);
  assert.equal(r.headers.location, '/sub/?x=1');
});

test('scripts, Three.js and voice files have the right types', async () => {
  assert.match((await req('GET', '/sub/sub.js')).headers['content-type'], /text\/javascript/);
  assert.match((await req('GET', '/vendor/three/build/three.module.min.js')).headers['content-type'], /text\/javascript/);
  assert.match((await req('GET', '/voice/m/sub.mp3')).headers['content-type'], /audio\/mpeg/);
  assert.match((await req('GET', '/voice/f/hub.json')).headers['content-type'], /application\/json/);
});

test('unchanged files answer 304', async () => {
  const a = await req('GET', '/index.html');
  const b = await req('GET', '/index.html', { headers: { 'If-None-Match': a.headers.etag } });
  assert.equal(b.status, 304);
});

test('nothing outside public/ or hidden can be read', async () => {
  for (const p of ['/../package.json', '/%2e%2e/package.json', '/..%2fpackage.json', '/.env', '/core/../../server/app.js']) {
    const r = await req('GET', p);
    assert.equal(r.status, 404, p);
  }
});

test('other host names are refused', async () => {
  const r = await req('GET', '/', { headers: { Host: 'evil.example:8080' } });
  assert.equal(r.status, 403);
  assert.equal((await req('GET', '/', { headers: { Host: 'wanwu.localhost:8080' } })).status, 200);
});

test('/api/health', async () => {
  const r = await req('GET', '/api/health');
  assert.equal(r.status, 200);
  const j = JSON.parse(r.text);
  assert.equal(j.ok, true);
  assert.equal(j.app, 'wanwu-lab');
});

test('/api/tts is reserved: 501', async () => {
  const r = await req('POST', '/api/tts', { headers: { 'Content-Type': 'application/json' }, body: '{"text":"你好"}' });
  assert.equal(r.status, 501);
  assert.equal(JSON.parse(r.text).error, 'not_implemented');
});

test('/api/badges stores progress in data/badges.json', async () => {
  let r = await req('GET', '/api/badges');
  assert.equal(r.status, 200);
  assert.deepEqual(JSON.parse(r.text).sections, {});

  const json = { 'Content-Type': 'application/json' };
  r = await req('POST', '/api/badges', { headers: json, body: JSON.stringify({ sections: { names: ['大宝', '二宝'], sub: [{ b: ['sink'] }, { b: [] }] } }) });
  assert.equal(r.status, 200);
  r = await req('POST', '/api/badges', { headers: json, body: JSON.stringify({ sections: { bike: [{ b: ['ride'] }, { b: [] }] } }) });
  const saved = JSON.parse(fs.readFileSync(path.join(dataDir, 'badges.json'), 'utf8'));
  assert.deepEqual(Object.keys(saved.sections).sort(), ['bike', 'names', 'sub']);
  assert.deepEqual(saved.sections.sub[0].b, ['sink']);
  assert.deepEqual(JSON.parse((await req('GET', '/api/badges')).text).sections, saved.sections);

  assert.equal((await req('POST', '/api/badges', { headers: { 'Content-Type': 'text/plain' }, body: '{}' })).status, 415);
  assert.equal((await req('POST', '/api/badges', { headers: json, body: '{oops' })).status, 400);
  assert.equal((await req('POST', '/api/badges', { headers: json, body: '{"sections":{"Bad Key":1}}' })).status, 400);
  assert.equal((await req('POST', '/api/badges', { headers: { ...json, Origin: 'https://evil.example' }, body: '{"sections":{"x":1}}' })).status, 403);
  assert.equal((await req('POST', '/api/badges', { headers: { ...json, Origin: 'http://wanwu.localhost:8080' }, body: '{"sections":{"x":1}}' })).status, 200);
  assert.equal((await req('DELETE', '/api/badges')).status, 405);
});

test('unknown API paths are 404 JSON', async () => {
  const r = await req('GET', '/api/nope');
  assert.equal(r.status, 404);
  assert.match(r.headers['content-type'], /json/);
});
