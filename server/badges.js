// Badge progress kept in data/badges.json (data/ is not committed).
// Shape: { version: 1, updatedAt, sections: { names: [...], bike: [...], gen: [...], sub: [...] } }
// The sections mirror what the pages keep in the browser today (wl.names, <exhibit>.players);
// the pages do not call this API yet, it is here for syncing later.
import fs from 'node:fs/promises';
import path from 'node:path';

export const SECTION_KEY = /^[a-z][a-z0-9_-]{0,31}$/;
export const MAX_SECTIONS = 64;

const empty = () => ({ version: 1, updatedAt: null, sections: {} });

export function badgeStore(dir) {
  const file = path.join(dir, 'badges.json');
  let chain = Promise.resolve();

  async function read() {
    let text;
    try {
      text = await fs.readFile(file, 'utf8');
    } catch (e) {
      if (e.code === 'ENOENT') return empty();
      throw e;
    }
    try {
      const data = JSON.parse(text);
      if (data && typeof data === 'object' && data.sections && typeof data.sections === 'object' && !Array.isArray(data.sections)) return data;
    } catch {}
    // a damaged file is set aside rather than overwritten, so nothing is lost silently
    await fs.rename(file, path.join(dir, `badges.broken-${Date.now()}.json`)).catch(() => {});
    return empty();
  }

  // writes are queued so two requests never interleave; each write goes to a temp file first, then replaces the old one
  function update(sections) {
    const run = chain.then(async () => {
      const data = await read();
      Object.assign(data.sections, sections);
      data.version = 1;
      data.updatedAt = new Date().toISOString();
      await fs.mkdir(dir, { recursive: true });
      const tmp = `${file}.${process.pid}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
      await fs.rename(tmp, file);
      return data;
    });
    chain = run.catch(() => {});
    return run;
  }

  return { read: () => chain.then(read), update, file };
}

// Checks a POST body: { sections: { <key>: <any JSON>, ... } }. Returns an error message (Chinese) or null.
export function checkSections(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return '请求内容要是一个 JSON 对象。';
  const s = body.sections;
  if (!s || typeof s !== 'object' || Array.isArray(s)) return '缺少 sections，或者 sections 不是对象。';
  const keys = Object.keys(s);
  if (!keys.length) return 'sections 是空的。';
  if (keys.length > MAX_SECTIONS) return `sections 最多 ${MAX_SECTIONS} 项。`;
  const bad = keys.find((k) => !SECTION_KEY.test(k));
  if (bad) return `名字不合规：${bad.slice(0, 40)}（只能用小写字母、数字、- 和 _，以字母开头）。`;
  return null;
}
