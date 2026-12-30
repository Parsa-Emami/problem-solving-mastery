// The build prepends a versioned directory and an allowlist relative to this registration.
const scope = self.registration.scope;
const namespace = 'mastery:'+scope;
const cacheName = namespace+new URL(directory+'/',scope).pathname;
const url = file => new URL(file,scope).href;
const assets = new Set(files.map(url));
const shell = url('index.html');
const extras = workspaces.map(url);
const feed = url('data/daily.json');

self.addEventListener('install',event => event.waitUntil((async () => {
  const cache = await caches.open(cacheName);
  await cache.addAll([...assets,...extras,shell,feed].map(path => new Request(path,{cache:'reload'})));
  const entries = await Promise.all([shell,...extras].map(async key => (await cache.match(key)).text()));
  if (!entries[0].includes(directory+'/app.mjs') || entries.some(html => !html.includes(directory+'/'))) {
    await caches.delete(cacheName);
    throw Error('The deployment changed during download.');
  }
  await self.skipWaiting();
})()));

self.addEventListener('activate',event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key !== cacheName && key.startsWith(namespace+new URL('assets/',scope).pathname)) await caches.delete(key);
  }
  await self.clients.claim();
})()));

self.addEventListener('fetch',event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const address = new URL(request.url);
  address.search = '';
  address.hash = '';
  const navigation = request.mode === 'navigate' && [scope,shell].includes(address.href);
  const extra = request.mode === 'navigate' && extras.includes(address.href);
  const studio = address.href === url(directory+'/studio.html');
  const immutable = assets.has(studio ? address.href : request.url);
  if (!navigation && !extra && !immutable && request.url !== feed) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const key = navigation ? shell : extra || studio ? address.href : request.url;
    if (immutable) return await cache.match(key) || fetch(request);
    try {
      const response = await fetch(request);
      if (response.ok) {
        if (key === feed) await cache.put(key,response.clone());
        return response;
      }
      return await cache.match(key) || response;
    } catch {
      return await cache.match(key) || Response.error();
    }
  })());
});
