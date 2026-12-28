// Offline-Betrieb: erst Netz (damit Updates sofort ankommen), sonst gespeicherte Kopie.
const CACHE = "lachstopp-app";
const FILES = ["./", "lachstopp.js", "manifest.webmanifest", "icon-192.png", "icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(answer(request));
});

async function answer(request) {
  const cache = await caches.open(CACHE);
  const key = request.mode === "navigate" ? "./" : request;
  const cached = await cache.match(key);
  const network = fetch(request.url, { cache: "no-cache" }).then((response) => {
    if (response.ok) cache.put(key, response.clone());
    return response;
  });
  if (!cached) return network;
  const timeout = new Promise((resolve) => setTimeout(() => resolve(cached), 2500));
  return Promise.race([network.then((r) => (r.ok ? r : cached)).catch(() => cached), timeout]);
}
