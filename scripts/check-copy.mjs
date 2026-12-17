#!/usr/bin/env node
// check-copy.mjs: finds middle dots and em dashes in user-facing copy.
// Canonical copy: RoHumanist/claude-kit 0_도구/문체검사/check-copy.mjs (version 2026-12-17).
// Rule: claude-kit 0_원칙/문체_원칙_260930.md section 1, items 1 and 2. Sites copy this file unchanged and run it in the build.
// No dependencies. Node 18+.
//
// Usage: node check-copy.mjs <path>... [--config <copy-check.json>]
// Exit codes: 0 = no violations, 1 = violations, 2 = nothing was checked (wrong path or no matching files).
//
// copy-check.json (optional, looked up next to the first path and in the current folder):
//   {
//     "allow": ["exact official name with a dot", ...],           // removed before checking
//     "skipJsonKeys": { "src/data/x.json": ["target"], "*": [] }, // JSON keys that hold quoted source text
//     "exclude": ["dist/data/"]                                   // path substrings to skip
//   }
// What is not checked: code comments (// and /* */), text inside escaped quotes in JSON strings (\"...\"),
// text inside curly quotes and corner brackets, and a bullet (U+2022) at the start of a line (a list marker).
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, extname, dirname, resolve } from 'node:path';

const DOTS = { '\u00B7': 'middle dot U+00B7', '\u318D': 'hangul araea U+318D', '\u2027': 'hyphenation point U+2027',
  '\u2219': 'bullet operator U+2219', '\u30FB': 'katakana middle dot U+30FB', '\uFF65': 'halfwidth middle dot U+FF65',
  '\u22C5': 'dot operator U+22C5' };
const DASHES = { '\u2014': 'em dash U+2014', '\u2013': 'en dash U+2013', '\u2015': 'horizontal bar U+2015' };
const BAD = new RegExp('[' + Object.keys(DOTS).join('') + Object.keys(DASHES).join('') + ']', 'g');
const MIDBULLET = /(\S[ \t]*)\u2022/g; // a bullet after other text on the same line is a separator
const EXT = new Set(['.html', '.htm', '.md', '.txt', '.json', '.yaml', '.yml', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.vue', '.svelte', '.astro', '.css', '.xml']);
const CODE = new Set(['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.vue', '.svelte', '.astro', '.css']);
const SKIPDIR = new Set(['node_modules', '.git', '.next', '.vercel', '.turbo', '_archive', '9_보관', 'coverage']);

const args = process.argv.slice(2);
let configPath = null;
const roots = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--config') configPath = args[++i];
  else roots.push(args[i]);
}
if (!roots.length) { console.error('usage: node check-copy.mjs <path>... [--config copy-check.json]'); process.exit(2); }

function loadConfig() {
  const tries = configPath ? [configPath] : [join(dirname(resolve(roots[0])), 'copy-check.json'), join(resolve(roots[0]), 'copy-check.json'), 'copy-check.json'];
  for (const p of tries) if (existsSync(p) && statSync(p).isFile()) return { ...JSON.parse(readFileSync(p, 'utf8')), _path: p };
  if (configPath) { console.error(`config not found: ${configPath}`); process.exit(2); }
  return {};
}
const cfg = loadConfig();
const allow = (cfg.allow || []).slice().sort((a, b) => b.length - a.length);
const excludes = cfg.exclude || [];
const skipKeys = cfg.skipJsonKeys || {};

function walk(p, out) {
  const st = statSync(p);
  if (st.isDirectory()) {
    for (const name of readdirSync(p)) if (!SKIPDIR.has(name)) walk(join(p, name), out);
  } else if (EXT.has(extname(p).toLowerCase())) out.push(p);
  return out;
}

const blank = s => s.replace(/[^\n]/g, ' ');
function stripComments(text) {
  // block comments (also JSX {/* */}), then line comments that start a line or follow whitespace (keeps https://)
  return text.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/(^|[ \t])\/\/[^\n]*/gm, (m, pre) => pre + blank(m.slice(pre.length)));
}
const stripQuotes = s => s.replace(/\u201C[^\u201D]*\u201D|\u300C[^\u300D]*\u300D/g, blank);
function stripAllowed(s) {
  for (const a of allow) if (a && s.includes(a)) s = s.split(a).join(blank(a));
  return s;
}

const hits = [];
function scanText(file, text, where, orig) {
  const lines = text.split('\n');
  const origLines = (orig ?? text).split('\n');
  lines.forEach((line, i) => {
    const found = [];
    for (const m of line.matchAll(BAD)) found.push([m.index, DOTS[m[0]] || DASHES[m[0]]]);
    for (const m of line.matchAll(MIDBULLET)) found.push([m.index + m[1].length, 'bullet used as separator U+2022']);
    for (const [at, kind] of found) hits.push({ file, where: where ? where : `${i + 1}`, kind, at, line: origLines[i] ?? line });
  });
}

function scanJson(file, raw, rel) {
  let data;
  try { data = JSON.parse(raw); } catch { return scanText(file, stripQuotes(stripAllowed(raw)), '', raw); }
  const skip = new Set([...(skipKeys['*'] || []), ...(skipKeys[rel] || [])]);
  const visit = (v, path, key) => {
    if (typeof v === 'string') {
      if (skip.has(key)) return;
      // inside a JSON string, \"...\" is quoted source text
      const own = stripAllowed(stripQuotes(v.replace(/"[^"]*"/g, blank)));
      scanText(file, own, path, v);
    } else if (Array.isArray(v)) v.forEach((x, i) => visit(x, `${path}[${i}]`, key));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) visit(x, path ? `${path}.${k}` : k, k);
  };
  visit(data, '', '');
}

let files = [];
for (const r of roots) {
  if (!existsSync(r)) { console.error(`path not found: ${r}`); process.exit(2); }
  files = files.concat(walk(r, []));
}
const base = process.cwd();
files = files.filter(f => !excludes.some(x => relative(base, f).split('\\').join('/').includes(x)));
if (!files.length) { console.error('check-copy: nothing checked (no matching files)'); process.exit(2); }

for (const f of files) {
  const rel = relative(base, f).split('\\').join('/');
  const ext = extname(f).toLowerCase();
  if (rel.endsWith('copy-check.json')) continue;
  let text = readFileSync(f, 'utf8');
  if (ext === '.json') { scanJson(rel, text, rel); continue; }
  const orig = text;
  if (CODE.has(ext)) text = stripComments(text);
  scanText(rel, stripAllowed(stripQuotes(text)), '', orig);
}

const byFile = new Map();
for (const h of hits) byFile.set(h.file, (byFile.get(h.file) || 0) + 1);
for (const h of hits.slice(0, 200)) {
  const ctx = h.line.slice(Math.max(0, h.at - 30), h.at + 30).trim();
  console.log(`${h.file}:${h.where}: ${h.kind}: ...${ctx}...`);
}
if (hits.length > 200) console.log(`... ${hits.length - 200} more`);
console.log(`check-copy: ${files.length} files, ${hits.length} violations in ${byFile.size} files${cfg._path ? ` (config ${relative(base, cfg._path)})` : ''}`);
process.exit(hits.length ? 1 : 0);
