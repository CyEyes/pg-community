#!/usr/bin/env node
/* Fails when the four language files differ in keys or a key used as t('...') is missing. */
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'src', 'i18n');
const langs = ['en', 'vi', 'ko', 'zh'];
const files = Object.fromEntries(langs.map((l) => [l, JSON.parse(fs.readFileSync(path.join(dir, `${l}.json`), 'utf8'))]));
let failed = false;

for (const l of langs.slice(1)) {
  const missing = Object.keys(files.en).filter((k) => !(k in files[l]));
  const extra = Object.keys(files[l]).filter((k) => !(k in files.en));
  if (missing.length || extra.length) {
    failed = true;
    console.error(`${l}: missing ${missing.length} ${missing.slice(0, 5)} extra ${extra.length} ${extra.slice(0, 5)}`);
  }
}

const used = new Set();
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
  const p = path.join(d, e.name);
  if (e.isDirectory()) walk(p);
  else if (/\.(tsx?|jsx?)$/.test(e.name) && !/\.test\./.test(e.name)) {
    for (const m of fs.readFileSync(p, 'utf8').matchAll(/\bt\(\s*'([a-zA-Z_]+\.[\w.\-]+)'/g)) used.add(m[1]);
  }
});
walk(path.join(__dirname, '..', 'src'));
const unknown = [...used].filter((k) => !(k in files.en));
if (unknown.length) {
  failed = true;
  console.error('Keys used in code but missing from en.json:', unknown);
}

console.log(`${Object.keys(files.en).length} keys × ${langs.length} languages, ${used.size} static keys used`);
process.exit(failed ? 1 : 0);
