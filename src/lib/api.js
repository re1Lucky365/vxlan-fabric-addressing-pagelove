// api.js — the browser side of the Pagelove data model.
//
// A network is one HTML document (/networks/<id>/data.html) with two writable
// regions: #network (settings) and #allocations (the register). The id is a
// long random string and the URL is the capability: anyone holding the link
// may read and edit. Every mutation is an HTTP verb on one element, addressed
// with `Range: selector=…`; the server validates, authorises and broadcasts
// it. Nothing here is more than fetch().

export const ALLOC_TYPE = 'urn:vxlan-fabric:Allocation';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** What the server-composed route page told us about the network in the URL. */
export function routeInfo() {
  const m = location.pathname.match(/^\/n\/([^/]+)\/?/);
  if (!m) return null;
  const path = document.getElementById('vx-data-path')?.getAttribute('content') || null;
  const name = document.getElementById('vx-network-name')?.getAttribute('content') || null;
  return { id: m[1], dataPath: path, name };
}

export function newId() {
  return 'a-' + Math.random().toString(36).slice(2, 10);
}

async function errorFrom(res) {
  let msg = '';
  try {
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    const el = doc.querySelector('[itemprop="message"], [itemprop="description"]');
    msg = (el?.getAttribute('content') || el?.textContent || '').trim();
    // Pagelove prefixes validator messages with the schema URL; keep the human part.
    msg = msg.replace(/^\[[^\]]+\]:\s*(execution error:\s*)?(javascript\/module binding threw:\s*)?/, '');
    if (/schema-level @validate expression returned false/.test(msg)) msg = 'That SUBNET is already allocated in this network.';
  } catch { /* ignore */ }
  const e = new Error(msg || `${res.status} ${res.statusText}`);
  e.status = res.status;
  return e;
}

const num = (s) => (s == null || s === '' ? null : Number(s));

/** POST to the creation template; the platform stores the new document and redirects to it. Returns the new network id. */
export async function createNetwork({ name, dcId }) {
  const body = new URLSearchParams({ name, dcId });
  const res = await fetch('/templates/new-network.html', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  // fetch follows the 301 to the new data document; its URL carries the id.
  const m = res.url.match(/\/networks\/([^/]+)\/data\.html/);
  if (!res.ok || !m) throw await errorFrom(res);
  return m[1];
}

/** GET the network document and pull the regions out of its microdata. */
export async function loadNetwork(dataPath) {
  const res = await fetch(dataPath, { headers: { Accept: 'text/html' }, cache: 'no-store' });
  if (!res.ok) throw await errorFrom(res);
  const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
  const meta = (root, prop) => root?.querySelector(`:scope > meta[itemprop="${prop}"]`)?.getAttribute('content') ?? null;

  const net = doc.getElementById('network');
  const network = { id: meta(net, 'id'), name: meta(net, 'name'), dcId: meta(net, 'dcId') ?? '1', created: meta(net, 'created') };
  const allocations = [...doc.querySelectorAll('#allocations > li[itemscope]')].map((li) => ({
    id: li.id,
    network: meta(li, 'network'),
    subnet: num(meta(li, 'subnet')),
    mask: num(meta(li, 'mask')),
    mode: meta(li, 'mode') ?? 'new',
    vrfId: num(meta(li, 'vrfId')),
    name: meta(li, 'name') ?? '',
    notes: meta(li, 'notes') ?? '',
    created: meta(li, 'created'),
  }));
  return { network, allocations };
}

async function write(method, dataPath, selector, body) {
  const res = await fetch(dataPath, {
    method,
    headers: { Range: `selector=${selector}`, ...(body ? { 'Content-Type': 'text/html' } : {}) },
    body: body || undefined,
  });
  if (!res.ok) throw await errorFrom(res);
  return res;
}

/** Serialize an allocation exactly as the server's shape constraint and network-id trigger expect. */
export function allocationHtml(a, networkId) {
  const m = (p, v) => (v == null || v === '' ? '' : `<meta itemprop="${p}" content="${esc(v)}">`);
  return `<li itemscope itemtype="${ALLOC_TYPE}" id="${esc(a.id)}">` +
    `<meta itemprop="network" content="${esc(networkId)}">` +
    m('subnet', a.subnet) + m('mask', a.mask) + m('mode', a.mode) +
    (a.mode === 'existing' ? m('vrfId', a.vrfId) : '') +
    m('name', a.name) + m('notes', a.notes) + m('created', a.created) +
    `</li>`;
}

export const addAllocation = (dataPath, networkId, a) => write('POST', dataPath, '#allocations', allocationHtml(a, networkId));
export const updateAllocation = (dataPath, networkId, a) => write('PUT', dataPath, `#allocations > li#${a.id}`, allocationHtml(a, networkId));
export const deleteAllocation = (dataPath, id) => write('DELETE', dataPath, `#allocations > li#${id}`);

/** Rename the network or change its DC_ID. `prop` is 'name' or 'dcId'. */
export const setSetting = (dataPath, prop, value) => write('PUT', dataPath, `#network > meta[itemprop='${prop}']`, `<meta itemprop="${prop}" content="${esc(value)}">`);

/** Live updates: the server streams every mutation of the document over SSE. */
export function subscribe(dataPath, onChange) {
  const es = new EventSource(dataPath);
  es.addEventListener('mutation', onChange);
  es.addEventListener('reset', onChange);
  return () => es.close();
}

// ── Recently opened networks (this browser only; the link is the only key) ──
const RECENT_KEY = 'vxlan-fabric:recent';
export function recentNetworks() {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch { return []; }
}
export function rememberNetwork(id, name) {
  try {
    const list = recentNetworks().filter((n) => n.id !== id);
    list.unshift({ id, name, at: new Date().toISOString() });
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 20)));
  } catch { /* storage unavailable */ }
}
export function forgetNetwork(id) {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(recentNetworks().filter((n) => n.id !== id))); } catch { /* ignore */ }
}
