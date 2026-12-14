/* Ziyaretçi sayacı (Vercel sunucu işlevi + Upstash Redis)
   - toplam: ziyaret sayısı (aynı tarayıcı 24 saatte bir kez sayılır)
   - aktif : son 150 saniyede haber veren tarayıcı sayısı
   Yalnızca tarayıcının ürettiği rastgele bir kimlik tutulur; IP ya da dosya bilgisi kaydedilmez. */
const BETIK = `
if redis.call('SET', KEYS[3], 1, 'NX', 'EX', 86400) then redis.call('INCR', KEYS[1]) end
redis.call('ZADD', KEYS[2], ARGV[2], ARGV[1])
redis.call('ZREMRANGEBYSCORE', KEYS[2], 0, ARGV[2] - 150)
return { tonumber(redis.call('GET', KEYS[1])), redis.call('ZCARD', KEYS[2]) }`;

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return res.status(503).json({ hata: "Veritabanı bağlı değil" });
  const id = String((req.query && req.query.id) || "");
  if (!/^[a-z0-9-]{8,40}$/i.test(id)) return res.status(400).end();
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
      body: JSON.stringify(["EVAL", BETIK, 3, "sayac:toplam", "sayac:aktif", "sayac:gorulen:" + id,
        id, Math.floor(Date.now() / 1000)])
    });
    const j = await r.json();
    if (!r.ok || !j.result) throw new Error(j.error || r.status);
    res.status(200).json({ toplam: j.result[0], aktif: j.result[1] });
  } catch (e) {
    console.error(e);
    res.status(502).end();
  }
};
