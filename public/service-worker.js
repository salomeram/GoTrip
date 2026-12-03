const CACHE_NAME = "gotrip-pwa-v3";
const STATIC_URLS = [
  "/manifest.webmanifest",
  "/favicon.svg",
  "/pwa-icon.svg?v=3",
  "/pwa-icon-192.png?v=3",
  "/pwa-icon-512.png?v=3",
  "/apple-touch-icon.png?v=3",
  "/offline.html",
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const response = await fetch("/", { cache: "reload" });
    if (!response.ok) {
      throw new Error(`Could not cache the app shell: ${response.status}`);
    }

    await cache.put("/", response.clone());
    const html = await response.text();
    const assetUrls = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
      .map(([, path]) => new URL(path, self.location.origin))
      .filter((url) => url.origin === self.location.origin && /^\/assets\/.+\.(?:js|css)$/.test(url.pathname))
      .map((url) => url.href);

    await cache.addAll([...STATIC_URLS, ...assetUrls]);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames
      .filter((name) => name.startsWith("gotrip-pwa-") && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put("/", response.clone());
        }
        return response;
      } catch {
        const cache = await caches.open(CACHE_NAME);
        return await cache.match(request)
          || await cache.match("/")
          || await cache.match("/offline.html");
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) {
      return cached;
    }

    const response = await fetch(request);
    if (response.ok) {
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
