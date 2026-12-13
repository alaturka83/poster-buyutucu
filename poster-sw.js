/* Geçiş service worker'ı (sitenin kökünde)
   Poster Büyütücü eskiden sitenin kökündeydi; şimdi /poster/ klasöründe.
   Uygulamayı telefonuna eskiden kuranlarda bu dosya hâlâ kayıtlı. Bu sürüm:
   - Hiçbir sayfayı önbellekten vermez; açılış sayfası ve araçlar hep güncel gelir.
   - Hiçbir önbelleği silmez (yapay zekâ modelleri ve kütüphaneler korunur).
   - Eski kurulumlardaki "Paylaş → Poster Büyütücü" isteklerini yakalar,
     dosyayı saklar ve Poster Büyütücü'yü /poster/ adresinde açar.
   BU DOSYAYI SİLMEYİN: silinirse eski kurulumlarda paylaşım bozulur. */
const SHARE = "poster-paylasim";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method === "POST" && url.origin === location.origin && url.searchParams.has("share-target")) {
    e.respondWith(receiveShare(req));
  }
  // Diğer tüm istekler doğrudan internete gider.
});

async function receiveShare(req){
  const target = new URL("/poster/", location.origin);
  target.searchParams.set("paylasim", "1");
  try {
    const fd = await req.formData();
    const f = fd.getAll("file").find(x => x && typeof x !== "string");
    const c = await caches.open(SHARE);
    for (const k of await c.keys()) await c.delete(k);
    if (f) await c.put(new URL("/poster/paylasilan-dosya", location.origin).href, new Response(f, {
      headers: { "Content-Type": f.type || "application/octet-stream", "X-File-Name": encodeURIComponent(f.name || "paylasilan") }
    }));
  } catch(e) {}
  return Response.redirect(target.href, 303);
}
