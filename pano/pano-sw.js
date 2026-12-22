/* Pano Yazısı Atölyesi · service worker (/pano/ klasöründe çalışır)
   - Uygulama sayfası: önce internetten, internet yoksa önbellekten (güncellemeler hemen gelir).
   - Yazı tipleri ve PDF kitaplığı: önce önbellekten (değişmeyen dosyalar). Bunlardan biri değişirse APP sürümünü artırın.
   - Yalnızca "pano-" ile başlayan kendi önbelleklerini yönetir; aynı sitedeki diğer araçlara dokunmaz.
   - "pano-calisma": Poster Büyütücü'ye gidip dönünce eklenen görseller kaybolmasın diye tutulan geçici kopya. */
const APP = "pano-atolyesi-v1";
const CALISMA = "pano-calisma";

self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(hazirla().catch(() => {})); });
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("pano-") && k !== APP && k !== CALISMA) await caches.delete(k);
  await self.clients.claim();
})()));

// İnternetsiz kullanım için gereken her şeyi baştan indirir; yazı tipi listesi yazi.css'ten okunur.
async function hazirla(){
  const c = await caches.open(APP), css = await (await fetch("yazi.css")).text();
  const L = ["./", "yazi.css", "jspdf.umd.min.js", "../ortak/sayac.js", "../ortak/imza.webp", "../ortak/kilavuz.js", "../ortak/kilavuz.css", "kilavuz/veri.js", ...[...css.matchAll(/url\(([^)]+)\)/g)].map(m => m[1])];
  await Promise.all(L.map(u => c.add(u).catch(() => {})));
}

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(/\.woff2$|jspdf\.umd\.min\.js$/.test(url.pathname) ? cacheFirst(req) : networkFirst(req));
});

async function cacheFirst(req){
  const c = await caches.open(APP), hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok && res.type === "basic") c.put(req, res.clone()).catch(() => {});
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
