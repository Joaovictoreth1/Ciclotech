const worker = globalThis;
const { name, files } = /* precache */ null;
const pages = new Set([
  "/",
  "/index.html",
  "/guia.html",
  "/acessibilidade.html",
  "/offline.html",
  "/404.html",
]);

worker.addEventListener("install", (event) => {
  event.waitUntil(
    worker.caches.open(name).then((cache) => cache.addAll(files)),
  );
});

worker.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await worker.caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("ciclotech-shell:") && key !== name)
          .map((key) => worker.caches.delete(key)),
      );
      await worker.clients.claim();
    })(),
  );
});

worker.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== worker.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      worker.fetch(request).catch(async () => {
        const cache = await worker.caches.open(name);
        const path = url.pathname === "/" ? "/index.html" : url.pathname;
        const response = pages.has(path) && (await cache.match(path));
        return (
          response || (await cache.match("/offline.html")) || Response.error()
        );
      }),
    );
  } else if (files.includes(url.pathname)) {
    event.respondWith(
      worker.caches
        .open(name)
        .then(
          async (cache) =>
            (await cache.match(url.pathname)) || worker.fetch(request),
        ),
    );
  }
});
