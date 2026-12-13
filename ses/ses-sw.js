/* Ses Atölyesi · service worker (/ses/ klasöründe çalışır)
   - Uygulama sayfası: önce internetten, internet yoksa önbellekten (güncellemeler hemen gelir).
   - Yazı tipleri ve sabit sürümlü kütüphaneler (jsdelivr, Google Fonts): bir kez indirilir, sonra önbellekten gelir.
   - Konuşma tanıma modelini transformers.js kendi önbelleğinde tutar; bu dosya ona dokunmaz.
   - Yalnızca "ses-" ile başlayan kendi önbelleklerini yönetir; aynı sitedeki diğer araçlara dokunmaz. */
const APP = "ses-atolyesi-v1";
const CDN = "ses-kutuphaneler-v1";
const CDN_HOSTS = ["cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  const keep = [APP, CDN];
  for (const k of await caches.keys()) if (k.startsWith("ses-") && !keep.includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (CDN_HOSTS.includes(url.hostname)) { e.respondWith(cacheFirst(req)); return; }
  if (url.origin === location.origin && url.pathname.startsWith(new URL("./", location.href).pathname)) e.respondWith(networkFirst(req));
});

async function cacheFirst(req){
  const c = await caches.open(CDN), hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === "opaque") c.put(req, res.clone()).catch(() => {});
  return res;
}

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
