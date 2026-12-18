/* İmsakiye Atölyesi · service worker (/imsakiye/ klasöründe çalışır)
   - Uygulama sayfası: önce internetten, internet yoksa önbellekten (güncellemeler hemen gelir).
   - Yazı tipleri sayfaya gömülüdür; internetsiz de eksiksiz çalışır.
   - Yalnızca "imsakiye-" ile başlayan kendi önbelleklerini yönetir; aynı sitedeki diğer araçlara dokunmaz. */
const APP = "imsakiye-atolyesi-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("imsakiye-") && k !== APP) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (url.origin === location.origin) e.respondWith(networkFirst(req));
});

async function networkFirst(req){
  const c = await caches.open(APP);
  try {
    const res = await fetch(req);
    if (res.ok && res.type === "basic") c.put(req, res.clone()).catch(() => {});
    return res;
  } catch(err) {
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === "navigate") {
      const page = await c.match(new URL("./", location.href).href, { ignoreSearch: true });
      if (page) return page;
    }
    throw err;
  }
}
