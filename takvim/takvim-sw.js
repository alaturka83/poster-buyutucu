/* Fotoğraflı Takvim · service worker (/takvim/ klasöründe çalışır)
   - Uygulama sayfası: önce internetten, internet yoksa önbellekten (güncellemeler hemen gelir).
   - Yazı tipleri sayfaya gömülüdür; dış kütüphane yoktur, bu yüzden internetsiz de eksiksiz çalışır.
   - Yalnızca "takvim-" ile başlayan kendi önbelleklerini yönetir; aynı sitedeki diğer araçlara dokunmaz.
   - "takvim-calisma": Poster Büyütücü'ye gidip dönünce fotoğraf kaybolmasın diye tutulan geçici kopya. */
const APP = "takvim-atolyesi-v1";
const CALISMA = "takvim-calisma";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  const keep = [APP, CALISMA];
  for (const k of await caches.keys()) if (k.startsWith("takvim-") && !keep.includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (url.origin === location.origin) e.respondWith(networkFirst(req)); // takvim/ ve ortak dosyalar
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
