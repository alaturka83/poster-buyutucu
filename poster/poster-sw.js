/* Poster Büyütücü · service worker (/poster/ klasöründe çalışır)
   - Uygulama sayfası: önce internetten, internet yoksa önbellekten (güncellemeler hemen gelir).
   - Sabit sürümlü kütüphaneler ve yapay zekâ modelleri (jsdelivr, cdnjs): bir kez indirilir,
     sonra önbellekten gelir → yapay zekâ ile büyütme ve HEIC dönüştürme internetsiz de çalışır.
   - Android “Paylaş → Poster Büyütücü”: gelen dosyayı saklar, uygulamayı açar. */
const APP = "poster-buyutucu-v1";
const CDN = "poster-kutuphaneler-v1";
const SHARE = "poster-paylasim";
const CDN_HOSTS = ["cdn.jsdelivr.net", "cdnjs.cloudflare.com"];

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  const keep = [APP, CDN, SHARE];
  // Yalnızca Poster Büyütücü'nün kendi eski önbelleklerini siler; aynı sitedeki diğer araçlara (Ses Atölyesi vb.) dokunmaz.
  for (const k of await caches.keys()) if (k.startsWith("poster-") && !keep.includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method === "POST" && url.origin === location.origin && url.searchParams.has("share-target")) {
    e.respondWith(receiveShare(req, url));
    return;
  }
  if (req.method !== "GET") return;
  if (CDN_HOSTS.includes(url.hostname)) { e.respondWith(cacheFirst(req)); return; }
  if (url.origin === location.origin) e.respondWith(networkFirst(req));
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
      const page = await c.match(new URL("./", location.href).href, { ignoreSearch: true })
        || await c.match(new URL("index.html", location.href).href, { ignoreSearch: true });
      if (page) return page;
    }
    throw err;
  }
}

async function receiveShare(req, url){
  const back = new URL(url.pathname, url.origin); back.searchParams.set("paylasim", "1");
  try {
    const fd = await req.formData();
    const f = fd.getAll("file").find(x => x && typeof x !== "string");
    const c = await caches.open(SHARE);
    for (const k of await c.keys()) await c.delete(k);
    if (f) await c.put(new URL("paylasilan-dosya", location.href).href, new Response(f, {
      headers: { "Content-Type": f.type || "application/octet-stream", "X-File-Name": encodeURIComponent(f.name || "paylasilan") }
    }));
  } catch(e) {}
  return Response.redirect(back.href, 303);
}
