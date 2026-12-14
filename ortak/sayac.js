/* Ziyaretçi sayacı (ortak). Sayfadaki [data-sayac] öğesini doldurur.
   Sunucudan yanıt gelmezse (internet yok, veritabanı bağlı değil) öğe gizli kalır. */
(function () {
  var kutu = document.querySelector("[data-sayac]");
  if (!kutu) return;
  var METIN = {
    tr: ["şu an aktif", "toplam ziyaret"], en: ["online now", "total visits"],
    es: ["en línea", "visitas en total"], fr: ["en ligne", "visites au total"],
    it: ["online ora", "visite totali"], de: ["gerade online", "Besuche gesamt"],
    ar: ["متصل الآن", "إجمالي الزيارات"]
  };
  var id;
  try { id = localStorage.getItem("ziyaretci"); } catch (e) {}
  if (!id) {
    id = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
    try { localStorage.setItem("ziyaretci", id); } catch (e) {}
  }
  var son = null, zaman = 0;
  function ciz() {
    if (!son) return;
    var dil = (document.documentElement.lang || "tr").slice(0, 2);
    var m = METIN[dil] || METIN.en, n = new Intl.NumberFormat(dil);
    kutu.innerHTML = '<span><i></i><b>' + n.format(son.aktif) + '</b> ' + m[0] +
      '</span><span><b>' + n.format(son.toplam) + '</b> ' + m[1] + '</span>';
    kutu.hidden = false;
  }
  function yokla() {
    if (document.hidden || Date.now() - zaman < 30000) return;
    zaman = Date.now();
    fetch("/api/ziyaret/?id=" + id, { method: "POST" })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (v) { son = v; ciz(); })
      .catch(function () { son = null; kutu.hidden = true; });
  }
  var st = document.createElement("style");
  st.textContent =
    "[data-sayac]{display:flex;flex-wrap:wrap;gap:0 10px;font-size:12px;line-height:1.4;font-weight:500;white-space:nowrap;opacity:.8}" +
    "[data-sayac][hidden]{display:none}" +
    "[data-sayac][data-sayac] b{display:inline;font:inherit;font-weight:700;color:inherit}" +
    "[data-sayac][data-sayac] span{display:inline;font:inherit;color:inherit}" +
    "[data-sayac] i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#22c55e;margin-inline-end:5px}" +
    "@media print{[data-sayac]{display:none!important}}";
  document.head.appendChild(st);
  new MutationObserver(ciz).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  document.addEventListener("visibilitychange", yokla);
  setInterval(yokla, 60000);
  yokla();
})();
