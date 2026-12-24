const CACHE = 'alpha-powerful-bot-v3';
const SHELL = ["/", "/style.css", "/app.js", "/manifest.webmanifest", "/icons/alpha-powerful-bot.svg", "/luxtime/index.html", "/luxtime/styles.css", "/luxtime/app.js", "/luxtime/concepts/apex-verde.jpg", "/luxtime/concepts/azure-velocity.jpg", "/luxtime/concepts/carbon-inferno.jpg", "/luxtime/concepts/rose-chrono.jpg", "/luxtime/concepts/emerald-orbit.jpg", "/luxtime/concepts/titanium-noir.jpg", "/luxtime/concepts/violet-phantom.jpg", "/luxtime/concepts/midnight-blue.jpg", "/luxtime/concepts/crimson-racer.jpg", "/luxtime/concepts/ivory-royale.jpg", "/luxtime/concepts/obsidian-pulse.jpg", "/luxtime/concepts/diamond-eclipse.jpg", "/luxtime/concepts/electric-sapphire.jpg", "/luxtime/concepts/copper-vortex.jpg", "/luxtime/concepts/emerald-circuit.jpg", "/luxtime/concepts/scarlet-edge.jpg", "/luxtime/concepts/golden-apex.jpg", "/luxtime/concepts/crystal-velocity.jpg", "/luxtime/concepts/magenta-phantom.jpg", "/luxtime/concepts/carbon-royale.jpg"];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  event.respondWith(fetch(request).then((response) => {
    if (response.ok) caches.open(CACHE).then((cache) => cache.put(request, response.clone()));
    return response;
  }).catch(async () => (await caches.match(request)) || (await caches.match('/'))));
});
