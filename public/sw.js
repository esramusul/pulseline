const CACHE_NAME = "pulseline-v5";
const APP_SHELL = ["/", "/index.html", "/manifest.json", "/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(APP_SHELL.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Proactively cache all same-origin CSS, JS, and font resources reported by the page
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "CACHE_URLS" && Array.isArray(event.data.urls)) {
    event.waitUntil(
      caches.open(CACHE_NAME).then((cache) =>
        Promise.allSettled(
          event.data.urls.map(async (u) => {
            try {
              const res = await fetch(u);
              if (res && res.ok) {
                await cache.put(u, res);
              }
            } catch {
              // ignore individual offline fetch errors
            }
          })
        )
      )
    );
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Never intercept external API calls (Firebase, Google APIs, reCAPTCHA)
  if (url.origin !== self.location.origin) return;

  // Navigation requests: network-first, fallback to cached "/" or "/index.html"
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put("/", copy));
          return res;
        })
        .catch(async () => {
          const cachedRoot = await caches.match("/", { ignoreSearch: true });
          if (cachedRoot) return cachedRoot;
          const cachedIndex = await caches.match("/index.html", { ignoreSearch: true });
          if (cachedIndex) return cachedIndex;
          return new Response("Offline", { status: 503 });
        })
    );
    return;
  }

  // Static assets (_next/static CSS/JS/fonts, icons, manifest): cache-first with network fallback
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }));
    })
  );
});
