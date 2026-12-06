// Reads KEY=VALUE lines from a .env file into process.env (values already set in the environment win).
// Zero-dependency stand-in for dotenv; .env is never committed (see .gitignore).
import fs from 'node:fs';

export function loadEnv(file) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    return {};
  }
  const found = {};
  for (const raw of text.replace(/^﻿/, '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    let value = m[2];
    const quoted = value.length >= 2 && (value[0] === '"' || value[0] === "'") && value.at(-1) === value[0];
    value = quoted ? value.slice(1, -1) : value.replace(/\s+#.*$/, '').trim();
    found[m[1]] = value;
    if (!(m[1] in process.env)) process.env[m[1]] = value;
  }
  return found;
}
