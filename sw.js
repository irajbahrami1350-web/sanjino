const CACHE_NAME = "sanjino-shell-v1";
const APP_BASE = new URL("./", self.registration.scope);
const APP_HOME = new URL("./index.html", self.registration.scope);

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll([APP_BASE.href, APP_HOME.href]);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("sanjino-shell-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          await cache.put(APP_BASE.href, response.clone());
          await cache.put(APP_HOME.href, response.clone());
        }
        return response;
      } catch (error) {
        return (await cache.match(request)) || (await cache.match(APP_BASE.href)) || (await cache.match(APP_HOME.href));
      }
    })());
  }
});
