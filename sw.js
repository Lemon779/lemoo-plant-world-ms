// Service worker — offline thật (cổng 11): precache shell, cache-first
// asset chương (nạp khi chơi), network-first điều hướng. Bump VERSION
// khi đổi shell; asset cũ tự dọn theo cache name.
const VERSION = "plant-world-v6-20261227";
const SHELL = ["./", "index.html", "privacy.html", "manifest.webmanifest",
  "src/main.js", "src/core.js", "src/meta.js", "src/analytics.js",
  "src/i18n.js", "src/journey.js", "src/store-target.js",
  "src/logic/billing.js", "src/logic/monetization.js", "src/app/billing.js", "src/shop.js", "src/digital-goods.js",
  "src/store-bridge.js", "src/billing.js", "src/monetization.js",
  "src/logic/digitalGoods.js"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(
    ks.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (e.request.headers.has("range")) return; // Perf r2 24/12
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then((r) => {
      const copy = r.clone();
      caches.open(VERSION).then((c) => c.put("index.html", copy));
      return r;
    }).catch(() => caches.match("index.html")));
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
    // Perf/storage 23/12: chi cache 200 day du, khong cache mp4 —
    // video range tra 206, cache.put(206) reject; cinematic 44MB
    // cache-first lam phinh storage, stream truc tiep van xem duoc.
    if (r.status === 200 && /\.(webp|png|jpg|js|json|webmanifest|glb)$/.test(url.pathname)) {
      const copy = r.clone();
      caches.open(VERSION).then((c) => c.put(e.request, copy));
    }
    return r;
  })));
});
