// build-site.mjs — assemble the deployable site in dist/ after `vite build`.
//
//  1. Copy everything under site/ into dist/ verbatim …
//  2. … except site/platform/schemas.tmpl.html, whose __CALC_JS__ markers are
//     replaced with src/calc.js so the server validates with the same math the
//     browser renders, written as dist/platform/schemas.html.
//  3. Generate the parameterized route page dist/n/:id/index.html from the
//     Vite-built dist/index.html: same shell, plus a server-composed block that
//     resolves the network id in the URL to its data document.
import { cpSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = join(root, 'site');
const dist = join(root, 'dist');

if (!existsSync(join(dist, 'index.html'))) {
  console.error('dist/index.html missing — run `vite build` first (npm run build does both).');
  process.exit(1);
}

// 1. static site files
cpSync(site, dist, { recursive: true });
rmSync(join(dist, 'platform', 'schemas.tmpl.html'));

// 2. schemas with calc.js inlined
const calc = readFileSync(join(root, 'src', 'calc.js'), 'utf8');
const tmpl = readFileSync(join(site, 'platform', 'schemas.tmpl.html'), 'utf8');
if (!tmpl.includes('__CALC_JS__')) throw new Error('schemas.tmpl.html has no __CALC_JS__ marker');
writeFileSync(join(dist, 'platform', 'schemas.html'), tmpl.replaceAll('__CALC_JS__', calc));

// 3. route page for /n/<id>/
const shell = readFileSync(join(dist, 'index.html'), 'utf8');
const routeBlock = `
    <!-- Server-composed: resolve the network id in the URL to its data document. -->
    <div id="vx-route" hidden
         e:nets="\${[itemtype='urn:vxlan-fabric:Network']:has([itemprop='id']:value-equals(request.params.id))} from '/networks/*'"
         p:template="text/liquid">{% for n in nets limit: 1 %}<meta id="vx-data-path" content="{{ n.path }}"><meta id="vx-network-name" content="{{ n.name | escape }}">{% endfor %}</div>
`;
let route = shell.replace(
  /<html lang="en">/,
  '<html lang="en" xmlns:p="https://pagelove.org/1.0" xmlns:e="https://pagelove.org/Binding/Sessel">',
);
if (route === shell) throw new Error('could not find <html lang="en"> in dist/index.html');
route = route.replace('<div id="app"></div>', `<div id="app"></div>${routeBlock}`);
if (!route.includes('vx-route')) throw new Error('could not inject route block');
mkdirSync(join(dist, 'n', ':id'), { recursive: true });
writeFileSync(join(dist, 'n', ':id', 'index.html'), route);

console.log('site assembled in dist/:');
for (const f of ['index.html', 'n/:id/index.html', 'platform/schemas.html', 'platform/rules.html', 'platform/constraints.html', 'platform/triggers.html', 'templates/new-network.html']) {
  console.log('  ' + f + (existsSync(join(dist, f)) ? '' : '  (MISSING)'));
}
