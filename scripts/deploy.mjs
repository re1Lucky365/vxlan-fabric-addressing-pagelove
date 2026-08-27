// deploy.mjs — push dist/ to the Pagelove host over WebDAV.
//
//   PAGELOVE_API_KEY=pk_… PAGELOVE_WEBDAV_URL=… PAGELOVE_PUBLIC_URL=… node scripts/deploy.mjs [--dry-run] [--only <prefix>]
//
// All three can also live in a git-ignored .env (copy .env.example). The key
// additionally falls back to ./.apikey (git-ignored).
// Every existing file is replaced with If-Match on its current ETag (so a
// concurrent edit is never clobbered), new files use If-None-Match: *.
// Order: assets and platform docs first, entry HTML last.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

// Load KEY=value lines from a git-ignored .env (no dependency, no expansion).
if (existsSync(join(root, '.env'))) {
  for (const line of readFileSync(join(root, '.env'), 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
function requireEnv(name) {
  const v = (process.env[name] || '').trim();
  if (!v) { console.error(`Missing ${name}. Set it in the environment or in .env (see .env.example).`); process.exit(1); }
  return v.endsWith('/') ? v : v + '/';
}
// Deployment target: the host's exact advertised WebDAV URL (from the Pagelove
// console) and its public hostname. Both must be supplied via the environment
// or a git-ignored .env file — nothing host-specific is committed.
const WEBDAV = requireEnv('PAGELOVE_WEBDAV_URL');
const PUBLIC = requireEnv('PAGELOVE_PUBLIC_URL');

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;

let key = process.env.PAGELOVE_API_KEY;
if (!key && existsSync(join(root, '.apikey'))) key = readFileSync(join(root, '.apikey'), 'utf8').trim();
if (!key) { console.error('No API key: set PAGELOVE_API_KEY or create .apikey'); process.exit(1); }
const AUTH = { Authorization: `Bearer ${key}` };

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml' };

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

const files = walk(dist).map((p) => relative(dist, p).split('\\').join('/')).filter((f) => !only || f.startsWith(only));
// entry HTML pages last so nothing references an asset that isn't there yet
const isEntry = (f) => f === 'index.html' || f === 'n/:id/index.html';
files.sort((a, b) => (isEntry(a) - isEntry(b)) || a.localeCompare(b));

const dirs = new Set();
for (const f of files) { const parts = f.split('/'); for (let i = 1; i < parts.length; i++) dirs.add(parts.slice(0, i).join('/') + '/'); }

async function mkcol(dir) {
  const res = await fetch(WEBDAV + dir, { method: 'MKCOL', headers: AUTH });
  // 201 created; 405/409 = already exists
  if (![201, 405, 409].includes(res.status)) console.warn(`  MKCOL ${dir} -> ${res.status} ${await res.text()}`);
  return res.status;
}

async function etagOf(path) {
  const res = await fetch(WEBDAV + path, { method: 'PROPFIND', headers: { ...AUTH, Depth: '0' } });
  if (res.status === 404) return null;
  if (res.status !== 207) throw new Error(`PROPFIND ${path} -> ${res.status}`);
  const m = (await res.text()).replace(/\r?\n/g, '').match(/<[^>]*getetag[^>]*>([^<]*)<\/[^>]*getetag>/);
  if (!m) throw new Error(`no ETag in PROPFIND for ${path}`);
  return m[1];
}

let ok = 0, failed = 0;
console.log(`${dryRun ? '[dry run] ' : ''}deploying ${files.length} files to ${WEBDAV}`);
if (!dryRun) for (const d of [...dirs].sort()) await mkcol(encodeURI(d));

for (const f of files) {
  const body = readFileSync(join(dist, f));
  const type = TYPES[extname(f)] || 'application/octet-stream';
  if (dryRun) { console.log(`  would PUT ${f} (${type}, ${body.length}B)`); continue; }
  const etag = await etagOf(encodeURI(f));
  const headers = { ...AUTH, 'Content-Type': type, ...(etag ? { 'If-Match': etag } : { 'If-None-Match': '*' }) };
  const res = await fetch(WEBDAV + encodeURI(f), { method: 'PUT', headers, body });
  if ([200, 201, 204].includes(res.status)) {
    ok++;
    console.log(`  PUT ${f} -> ${res.status}${etag ? ' (replaced)' : ' (created)'}`);
  } else {
    failed++;
    console.error(`  PUT ${f} -> ${res.status}\n${(await res.text()).slice(0, 600)}`);
  }
}

if (!dryRun) {
  // Read-back check for byte-identical non-HTML files (HTML is re-serialized by the platform).
  let mism = 0;
  for (const f of files.filter((f) => extname(f) !== '.html')) {
    const res = await fetch(WEBDAV + encodeURI(f), { headers: AUTH });
    const remote = Buffer.from(await res.arrayBuffer());
    if (!remote.equals(readFileSync(join(dist, f)))) { mism++; console.error(`  read-back differs: ${f}`); }
  }
  const pub = await fetch(`${PUBLIC}?cb=${Date.now()}`);
  console.log(`\n${ok} written, ${failed} failed, ${mism} read-back mismatches; public GET / -> ${pub.status}`);
  if (failed || mism) process.exit(1);
}
