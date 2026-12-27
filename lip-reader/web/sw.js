// Service worker mínimo: cachea solo la cáscara de la app; las llamadas a /api/ siempre van a la red.
const C = "labios-v1", SHELL = ["/", "/app.js", "/manifest.webmanifest", "/icon.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(SHELL))));
self.addEventListener("fetch", (e) => { if (new URL(e.request.url).pathname.startsWith("/api/")) return; e.respondWith(fetch(e.request).catch(() => caches.match(e.request))); });
