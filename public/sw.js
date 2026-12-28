// Keeps the game usable on weak internet. Pages and code always come fresh from the network when there is one, so an update
// reaches everyone at once. Big files that never change, and AI voices that were already played, come from the phone.
const SHELL = 'shell-1', FILES = 'files-2', VOICES = 'voices-1', KEEP = [SHELL, FILES, VOICES], MOST = 160;
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then((c) => c.add('/')).catch(() => {})); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

const put = async (name, req, res) => { const c = await caches.open(name); await c.put(req, res); if (name === VOICES) { const keys = await c.keys(); await Promise.all(keys.slice(0, Math.max(0, keys.length - MOST)).map((k) => c.delete(k))); } };
/** From the phone first. */
async function kept(e, name, may = () => true) {
  const hit = await caches.match(e.request); if (hit) return hit; const res = await fetch(e.request);
  if (res.status === 200 && may(res)) e.waitUntil(put(name, e.request, res.clone()).catch(() => {})); return res;
}
/** From the network first. A browser can hold a file back for 20 seconds when an earlier visit stopped halfway. So after two and a half
    seconds the file is asked for again in a way that skips that queue, and the first answer wins. The saved copy is for when there is no network. */
async function fresh(e) {
  const page = e.request.mode === 'navigate', again = () => fetch(e.request.url, { cache: 'no-store', credentials: 'same-origin' });
  try {
    let timer; const first = fetch(e.request), second = new Promise((go) => { timer = setTimeout(go, 2500); first.then(() => clearTimeout(timer), go); }).then(again); // if there is no network at all, it asks again at once
    const res = await Promise.any([first, second]);
    if (res.status === 200) e.waitUntil(put(SHELL, e.request, res.clone()).catch(() => {})); return res;
  } catch (x) { const hit = await caches.match(e.request, { ignoreSearch: page }) || (page && await caches.match('/')); if (hit) return hit; throw x; }
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/^\/(fonts|sfx|vendor|games)\//.test(u.pathname)) return e.respondWith(kept(e, FILES));
  // A person's recording is never kept: the server marks it private, because it can be deleted at any time.
  if (u.pathname === '/api/audio' && u.searchParams.has('id')) return e.respondWith(kept(e, VOICES, (r) => /public/.test(r.headers.get('cache-control') || '')));
  if (u.pathname === '/api/sample' || (!u.pathname.startsWith('/api/') && !/^\/(setup|admin)/.test(u.pathname))) return e.respondWith(fresh(e));
});
