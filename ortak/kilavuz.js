/* ================= ATÖLYE · KULLANIM KILAVUZU (ortak motor) =================
   Poster Büyütücü ve Ses Atölyesi için ortak, resimli ve hareketli kılavuz:
   - Kılavuz penceresi (❓ Kılavuz düğmesi ya da F1): bölümler, ekran görüntüsü üzerinde
     hareket eden imleç, vurgulanan alan, yakın plan ve adım adım anlatım.
   - "Uygulamada göster": kılavuzu kapatır, adımları gerçek ekranın üzerinde spot ışığıyla gösterir.
   - İlk ziyarette köşede bir karşılama kartı tanıtım turunu önerir (bir kez görünür).
   - Yazdır / PDF: kılavuzun tamamı numaralı ekran görüntüleriyle A4.
   İçerik her uygulamanın kendi klasöründeki kilavuz/veri.js dosyasından gelir (window.KILAVUZ).
   Dışarıya açılan tek nesne: window.Kilavuz = { ac, kapat, tur }
   Türkiye Atlası kılavuzundan uyarlanmıştır. */
(function () {
  'use strict';
  const D = () => window.KILAVUZ || null;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
  const SURE = 4600;
  const S = { bolum: null, adim: 0, oyna: true, yakin: true, zaman: null, slayt: null, ara: '' };
  const T = { b: null, A: [], i: 0, iz: null, no: 0 };
  const veri = () => (D() && D().bolumler) || [];
  const bul = k => veri().find(b => b.k === k);
  const anahtar = k => (D() && D().anahtar || 'atolye') + '.' + k;
  const oku = k => { try { return localStorage.getItem(anahtar(k)); } catch (e) { return null; } };
  const yaz = (k, v) => { try { localStorage.setItem(anahtar(k), v); } catch (e) { } };
  const azHareket = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const turkce = () => /^tr/i.test(document.documentElement.lang || 'tr');

  function gorulen() { try { return new Set(JSON.parse(oku('kilavuzOkunan') || '[]')); } catch (e) { return new Set(); } }
  function gorulduYaz(k) { const g = gorulen(); g.add(k); yaz('kilavuzOkunan', JSON.stringify([...g])); }
  function karsilandi() { yaz('kilavuzGordu', '1'); const h = $('#klvHos'); if (h) { h.classList.add('kapan'); setTimeout(() => h.remove(), 300); } }

  let tT;
  function toast(m) {
    let t = $('#klvToast');
    if (!t) { t = document.createElement('div'); t.id = 'klvToast'; t.setAttribute('role', 'status'); t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9800;background:#1d2433;color:#fff;padding:11px 18px;border-radius:12px;font:600 14px/1.4 system-ui,sans-serif;box-shadow:0 12px 30px rgba(0,0,0,.3);max-width:calc(100vw - 30px);text-align:center;transition:opacity .3s;opacity:0;pointer-events:none'; document.body.appendChild(t); }
    t.textContent = m; t.style.opacity = '1'; clearTimeout(tT); tT = setTimeout(() => { t.style.opacity = '0'; }, 3600);
  }
  const logo = () => (D() && D().logo) || '?';

  /* ---------- pencere ---------- */
  function ac(k) {
    karsilandi(); turKapat();
    if (!D()) { toast('Kılavuz verisi yüklenemedi.'); return; }
    let o = $('#kilavuz');
    if (!o) {
      o = document.createElement('div'); o.id = 'kilavuz'; o.className = 'klv'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Kullanım kılavuzu');
      o.innerHTML = `<div class="klvpen"><aside class="klvyan"><div class="klvlogo"><div class="dot">${logo()}</div><div><b>Kullanım Kılavuzu</b><small>${esc(D().ad)}</small></div></div>
        <div class="klvara"><input id="klvAra" placeholder="Kılavuzda ara…" aria-label="Kılavuzda ara" autocomplete="off"></div>
        <nav class="klvnav" id="klvNav"></nav>
        <div class="klvyanalt"><button class="klvbtn tam" data-ka="tur" data-k="basla">▶ Tanıtım turu</button><button class="klvbtn ince tam" data-ka="yazdir">🖨️ Yazdır / PDF</button></div></aside>
        <section class="klvana" id="klvAna" tabindex="-1"></section>
        <button class="klvkapat" data-ka="kapat" title="Kapat (Esc)" aria-label="Kılavuzu kapat">✕</button>${imzaSerit()}</div>`;
      document.body.appendChild(o);
      o.addEventListener('mousedown', e => { if (e.target === o) kapat(); });
      o.addEventListener('click', tikla);
      $('#klvAra').addEventListener('input', e => { S.ara = e.target.value; navCiz(); });
    }
    document.body.classList.add('klvacik');
    requestAnimationFrame(() => o.classList.add('acik'));
    git(k && bul(k) ? k : null);
  }
  function kapat() {
    const o = $('#kilavuz'); if (!o) return;
    dur(); clearInterval(S.slayt); o.classList.remove('acik'); document.body.classList.remove('klvacik');
    setTimeout(() => { if (!o.classList.contains('acik')) o.remove(); }, 260);
  }
  function tikla(e) {
    const b = e.target.closest('[data-ka]'); if (!b) return;
    const a = b.dataset.ka, k = b.dataset.k || null, j = +b.dataset.j;
    if (a === 'git') git(k);
    else if (a === 'tur') tur(k);
    else if (a === 'kapat') kapat();
    else if (a === 'yazdir') yazdir();
    else if (a === 'adim') adim(j);
    else if (a === 'onceki') adim(S.adim - 1);
    else if (a === 'sonraki') adim(S.adim + 1);
    else if (a === 'oyna') oynaDegis();
    else if (a === 'yakin') yakinDegis();
  }
  function git(k) {
    dur(); clearInterval(S.slayt);
    S.bolum = k; S.adim = 0;
    const a = $('#klvAna'); a.scrollTop = 0;
    if (!k) a.innerHTML = anaHTML(); else { const b = bul(k); a.innerHTML = b.ozel === 'klavye' ? klavyeHTML(b) : b.ozel === 'sss' ? sssHTML(b) : bolumHTML(b); gorulduYaz(k); }
    a.dataset.tur = !k ? 'ana' : bul(k).ozel ? 'ozel' : 'bolum';
    const sh = $('#klvSahne');
    if (sh) { let x0 = null, y0 = 0; sh.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
      sh.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) adim(S.adim + (dx < 0 ? 1 : -1)); }, { passive: true }); }
    const AL = $('#klvAdimlar');
    if (AL) { let zt; AL.addEventListener('scroll', () => { clearTimeout(zt); zt = setTimeout(() => {
      if (Date.now() - (S.prog || 0) < 700) return;           // kodla yapılan kaydırma
      const yatay = AL.scrollWidth > AL.clientWidth + 4; if (!yatay) return;
      const mer = AL.scrollLeft + AL.clientWidth / 2; let en = null, fark = 1e9;
      AL.querySelectorAll('li').forEach(li => { const f = Math.abs(li.offsetLeft + li.offsetWidth / 2 - mer); if (f < fark) { fark = f; en = +li.dataset.j; } });
      if (en != null && en !== S.adim) adim(en);
    }, 140); }, { passive: true }); }
    a.classList.remove('gir'); void a.offsetWidth; a.classList.add('gir');
    navCiz();
    if (!k) slaytBasla();
    else if (!bul(k).ozel) { const img = a.querySelector('.kvp img'); const bas = () => { adim(0, true); if (S.oyna) oyna(); }; if (img.complete) bas(); else img.onload = bas; }
    if (matchMedia('(max-width:860px)').matches) { const n = $('#klvNav .on'); if (n) n.scrollIntoView({ inline: 'center', block: 'nearest' }); }
  }
  function navCiz() {
    const g = gorulen(), q = norm(S.ara), V = veri();
    const uy = b => !q || norm(b.ad + ' ' + (b.ozet || '') + ' ' + (b.giris || '') + ' ' + (b.adim || []).map(a => a.b + ' ' + a.t).join(' ')).includes(q);
    let grp = '', h = `<button class="${!S.bolum ? 'on' : ''}" data-ka="git"><span class="ni">🏠</span><span class="nt">Giriş</span></button>`;
    V.filter(uy).forEach(b => {
      if (b.grup !== grp) { grp = b.grup; h += `<div class="ng">${esc(grp)}</div>`; }
      h += `<button class="${S.bolum === b.k ? 'on' : ''}" data-ka="git" data-k="${b.k}"><span class="ni">${b.ik}</span><span class="nt">${esc(b.ad)}</span>${g.has(b.k) ? '<span class="nok" title="Okundu">✓</span>' : ''}</button>`;
    });
    if (q && !V.some(uy)) h += '<p class="nbos">Sonuç yok</p>';
    $('#klvNav').innerHTML = h;
  }
  function imzaSerit() {
    const d = D(); if (!d.imza && !d.imzaYazi) return '';
    return `<div class="kimzabar">${d.imza ? `<img src="${esc(d.imza)}" alt="" onerror="this.remove()">` : ''}<span>${esc(d.imzaYazi || 'Uygulamalar İsa YALÇIN tarafından hazırlanmıştır.')}</span></div>`;
  }
  function imzaHTML() {
    const d = D(); if (!d.imza) return '';
    return `<div class="kimza"><img src="${esc(d.imza)}" alt="" onerror="this.remove()"><span>${esc(d.imzaYazi || 'Uygulamalar İsa YALÇIN tarafından hazırlanmıştır.')}</span></div>`;
  }

  /* ---------- giriş sayfası ---------- */
  function anaHTML() {
    const d = D(), V = veri(), g = d.giris || {}, okunan = gorulen();
    const res = (g.vitrin || V.map(b => b.k)).map(bul).filter(b => b && b.resim);
    const sy = g.sayilar || [];
    const gruplar = [...new Set(V.map(b => b.grup))];
    const icindekiler = gruplar.map(gr => { const L = V.filter(b => b.grup === gr); return `<div class="kgrp" style="--n:${Math.ceil(L.length / 2)}"><h4>${esc(gr)}</h4>${L.map(b => `<button class="kic" data-ka="git" data-k="${b.k}" title="${esc(b.ozet || '')}"><span class="kici">${b.ik}</span><span class="kict">${esc(b.ad)}</span>${okunan.has(b.k) ? '<span class="kicok" title="Okundu">✓</span>' : '<span class="kicok ok">›</span>'}</button>`).join('')}</div>`; }).join('');
    return `<div class="kana">
      <div class="khmetin">
        <div class="kover">Kullanım kılavuzu</div>
        <h1>${g.h1 || esc(d.ad) + "'ı<br><em>adım adım</em> keşfedin"}</h1>
        <p>${g.p || ''}</p>
        <div class="khbtn"><button class="klvbtn" data-ka="tur" data-k="basla">▶ 1 dakikalık tanıtım turu</button><button class="klvbtn ince" data-ka="git" data-k="${V[0] ? V[0].k : ''}">📖 Okumaya başla</button></div>
        ${sy.length ? `<div class="ksayac">${sy.map((x, i) => `<div style="--g:${i * 120}ms"><b data-say="${x[0]}">${Number(x[0]).toLocaleString('tr-TR')}</b><span>${esc(x[1])}</span></div>`).join('')}</div>` : ''}
        <div class="kalt">Kılavuzu istediğiniz an üstteki <b>❓ Kılavuz</b> düğmesiyle ya da <kbd>F1</kbd> tuşuyla açabilirsiniz.</div>
      </div>
      <div class="kanasag">
        ${res.length ? `<div class="kvitrin">
          <div class="kvcer"><i></i><i></i><i></i><span>${esc(d.ad)}</span></div>
          <div class="kslayt" style="aspect-ratio:${(d.boyut || [1400, 860]).join('/')}">${res.map((b, i) => `<img src="${b.resim}" alt="${esc(b.ad)}" class="${i === 0 ? 'on' : ''}" data-ad="${esc(b.ad)}">`).join('')}</div>
          <div class="kvalt"><span class="kvad" id="klvSlAd">${esc(res[0].ad)}</span><span class="knokta">${res.map((b, i) => `<i class="${i === 0 ? 'on' : ''}" data-i="${i}" title="${esc(b.ad)}"></i>`).join('')}</span></div>
        </div>` : ''}
        <div class="kicindekiler"><div class="kicbas"><b>Bölümler</b><span>${V.length} bölüm</span></div><div class="kicgrid">${icindekiler}</div></div>
      </div>
    </div>`;
  }
  function slaytBasla() {
    if (!azHareket()) document.querySelectorAll('#klvAna [data-say]').forEach(e => { const n = +e.dataset.say, t0 = performance.now(); const f = t => { const p = Math.min(1, (t - t0) / 1100), v = Math.round(n * (1 - Math.pow(1 - p, 3))); e.textContent = v.toLocaleString('tr-TR'); if (p < 1 && document.contains(e)) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    let i = 0;
    const goster = n => {
      const I = [...document.querySelectorAll('#klvAna .kslayt img')], N = [...document.querySelectorAll('#klvAna .knokta i')]; if (!I.length) return false;
      I[i].classList.remove('on'); if (N[i]) N[i].classList.remove('on'); i = (n + I.length) % I.length; I[i].classList.add('on'); if (N[i]) N[i].classList.add('on');
      const a = $('#klvSlAd'); if (a) { a.classList.remove('gir'); void a.offsetWidth; a.textContent = I[i].dataset.ad; a.classList.add('gir'); }
      return true;
    };
    document.querySelectorAll('#klvAna .knokta i').forEach(n => n.addEventListener('click', () => { goster(+n.dataset.i); clearInterval(S.slayt); S.slayt = setInterval(() => { if (!goster(i + 1)) clearInterval(S.slayt); }, 3600); }));
    S.slayt = setInterval(() => { if (!goster(i + 1)) clearInterval(S.slayt); }, 3600);
  }

  /* ---------- bölüm sayfası: hareketli sahne ---------- */
  function bolumHTML(b) {
    const V = veri(), i = V.indexOf(b), N = V.length;
    const [bw, bh] = b.boy || D().boyut || [1400, 860];
    return `<div class="kbol">
      <div class="kbolbas"><div class="kbmetin"><div class="kover">Bölüm ${i + 1} / ${N} · ${esc(b.grup)}</div><h2><span>${b.ik}</span>${esc(b.ad)}</h2><p>${esc(b.giris)}</p></div>
        <div class="kbbtn"><button class="klvbtn" data-ka="tur" data-k="${b.k}" title="Kılavuzu kapatıp bu adımları ekranın üzerinde gösterir">✨ Uygulamada göster</button>
        <button class="klvbtn ince ${S.yakin ? 'on' : ''}" id="klvYakin" data-ka="yakin" title="Anlatılan yeri büyüt">🔍 Yakın plan</button></div></div>
      <div class="kgovde">
        <div class="ksol"><div class="ksahne" id="klvSahne" style="--r:${(bw / bh).toFixed(4)}">
          <div class="kcer"><i></i><i></i><i></i><span>${esc(D().ad)} · ${esc(b.ad)}</span></div>
          <div class="kvp" style="aspect-ratio:${bw}/${bh}">
            <div class="kzoom" id="klvZoom"><img src="${b.resim}" alt="${esc(b.ad)} ekran görüntüsü" draggable="false"><div class="kvurgu" id="klvVurgu"></div></div>
            <div class="kisaret">${b.adim.map((a, j) => a.kutu ? `<button class="kis" data-j="${j}" data-ka="adim" aria-label="${j + 1}. adım: ${esc(a.b)}">${j + 1}</button>` : '').join('')}</div>
            <div class="kimlec" id="klvImlec"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M4 2.5l15 11.2-6.6 1.1 3.9 7.3-3.2 1.6-3.8-7.4-5.3 4.4z" fill="#fff" stroke="#0f172a" stroke-width="1.5" stroke-linejoin="round"/></svg><span class="kdalga"></span></div>
          </div>
          <div class="kaltyazi" id="klvAlt"></div>
        </div></div>
        <div class="ksag">
          <div class="kadbas"><b>Adımlar</b><span>${b.adim.length} adım · ‹ › ile gezin</span></div>
          <ol class="kadimlar" id="klvAdimlar">${b.adim.map((a, j) => `<li data-j="${j}" data-ka="adim"><span class="kno">${j + 1}</span><div><b>${esc(a.b)}</b><p>${esc(a.t)}</p></div><i class="kilerle"></i></li>`).join('')}</ol>
          ${b.ipucu ? `<div class="kipucu"><span>💡</span><p>${esc(b.ipucu)}</p></div>` : ''}
          ${altGezinti(V[i - 1], V[i + 1])}
        </div>
      </div>
    </div>`;
  }
  function altGezinti(o, s) {
    return `<div class="kgez">${o ? `<button data-ka="git" data-k="${o.k}"><small>← Önceki</small><b>${o.ik} ${esc(o.ad)}</b></button>` : '<span></span>'}${s ? `<button class="sag" data-ka="git" data-k="${s.k}"><small>Sonraki →</small><b>${s.ik} ${esc(s.ad)}</b></button>` : `<button class="sag" data-ka="git"><small>Bitti 🎉</small><b>🏠 Kılavuz girişine dön</b></button>`}</div>`;
  }
  function adim(j, ilk) {
    const b = bul(S.bolum); if (!b || b.ozel) return;
    const n = b.adim.length; j = ((j % n) + n) % n; S.adim = j;
    const a = b.adim[j], k = a.kutu, Z = $('#klvZoom'), Vu = $('#klvVurgu'), Im = $('#klvImlec'), Al = $('#klvAlt');
    if (!Z) return;
    let s = 1, tx = 0, ty = 0;
    if (k) {
      const w = k[2] / 100, h = k[3] / 100, cx = (k[0] + k[2] / 2) / 100, cy = (k[1] + k[3] / 2) / 100;
      if (S.yakin) s = Math.max(1, Math.min(2.1, .55 / Math.max(w, h * 1.1)));
      tx = Math.min(0, Math.max(1 - s, .5 - cx * s)); ty = Math.min(0, Math.max(1 - s, .5 - cy * s));
      Vu.style.cssText = `left:${k[0]}%;top:${k[1]}%;width:${k[2]}%;height:${k[3]}%;opacity:1;--s:${s}`;
      const ex = (tx + cx * s) * 100, ey = (ty + cy * s) * 100;
      Im.style.left = Math.min(96, ex) + '%'; Im.style.top = Math.min(94, ey) + '%'; Im.style.opacity = 1;
      Al.classList.toggle('ust', ey > 58);
    } else { Vu.style.opacity = 0; Im.style.opacity = 0; Al.classList.remove('ust'); }
    Z.style.transform = `translate(${tx * 100}%,${ty * 100}%) scale(${s})`;
    document.querySelectorAll('#klvSahne .kis').forEach(e => {
      const q = b.adim[+e.dataset.j].kutu; e.classList.toggle('on', +e.dataset.j === j);
      e.style.left = (tx + (q[0] / 100) * s) * 100 + '%'; e.style.top = (ty + (q[1] / 100) * s) * 100 + '%';
    });
    Im.classList.remove('tik'); clearTimeout(adim.t); if (k) adim.t = setTimeout(() => Im.classList.add('tik'), ilk ? 300 : 950);
    Al.innerHTML = `<span class="kano">${j + 1}</span><div class="kametin"><b>${esc(a.b)}</b><p>${esc(a.t)}</p></div>
      <div class="kakont"><button data-ka="onceki" aria-label="Önceki adım">‹</button><button data-ka="oyna" aria-label="${S.oyna ? 'Duraklat' : 'Oynat'}">${S.oyna ? '❚❚' : '▶'}</button><button data-ka="sonraki" aria-label="Sonraki adım">›</button></div>
      <i class="kaserit" style="animation-duration:${SURE}ms;${S.oyna ? '' : 'animation-play-state:paused'}"></i>`;
    Al.classList.remove('gir'); void Al.offsetWidth; Al.classList.add('gir');
    document.querySelectorAll('.kadimlar li').forEach(e => { const on = +e.dataset.j === j; e.classList.toggle('on', on); const x = e.querySelector('.kilerle'); x.style.animationDuration = SURE + 'ms'; x.style.animationPlayState = S.oyna ? 'running' : 'paused'; });
    const L = $('#klvAdimlar'), li = L && L.querySelector(`li[data-j="${j}"]`);
    if (li) { S.prog = Date.now(); const yatay = L.scrollWidth > L.clientWidth + 4; if (yatay) L.scrollTo({ left: li.offsetLeft - (L.clientWidth - li.offsetWidth) / 2, behavior: ilk ? 'auto' : 'smooth' }); else if (L.scrollHeight > L.clientHeight + 4) L.scrollTo({ top: li.offsetTop - (L.clientHeight - li.offsetHeight) / 2, behavior: ilk ? 'auto' : 'smooth' }); }
    if (S.oyna) oyna();
  }
  function oyna() { clearTimeout(S.zaman); S.zaman = setTimeout(() => { if (S.oyna && $('#klvZoom')) adim(S.adim + 1); }, SURE); }
  function dur() { clearTimeout(S.zaman); clearTimeout(adim.t); }
  function oynaDegis() { S.oyna = !S.oyna; if (!S.oyna) dur(); adim(S.adim); }
  function yakinDegis() { S.yakin = !S.yakin; const y = $('#klvYakin'); if (y) y.classList.toggle('on', S.yakin); adim(S.adim); }

  /* ---------- özel bölümler: kısayollar ve sık sorulanlar ---------- */
  function klavyeHTML(b) {
    const V = veri(), i = V.indexOf(b), TUS = D().tuslar || [], F = D().fare;
    return `<div class="kbolbas"><div class="kover">Bölüm ${i + 1} / ${V.length} · ${esc(b.grup)}</div><h2><span>${b.ik}</span>${esc(b.ad)}</h2><p>${esc(b.giris)}</p></div>
      <div class="ktuslar">${TUS.map((t, j) => `<div class="ktus" style="--g:${j * 90}ms"><div class="kkap">${t[0].map((x, n) => `<kbd style="--d:${(j * 0.35 + n * 0.22).toFixed(2)}s">${esc(x)}</kbd>`).join(t[1] ? `<span>${esc(t[1])}</span>` : '')}</div><div><b>${esc(t[2])}</b><p>${esc(t[3])}</p></div></div>`).join('')}</div>
      ${F ? `<div class="kfare"><div class="kfi">${F.ik || '🖱️'}</div><div><b>${esc(F.b)}</b><p>${esc(F.t)}</p></div></div>` : ''}
      ${altGezinti(V[i - 1], V[i + 1])}`;
  }
  function sssHTML(b) {
    const V = veri(), i = V.indexOf(b), SSS = D().sss || [], ep = D().eposta;
    return `<div class="kbolbas"><div class="kover">Bölüm ${i + 1} / ${V.length} · ${esc(b.grup)}</div><h2><span>${b.ik}</span>${esc(b.ad)}</h2><p>${esc(b.giris)}</p></div>
      <div class="ksss">${SSS.map((s, j) => `<details style="--g:${j * 50}ms"${j === 0 ? ' open' : ''}><summary>${s[0]}</summary><p>${s[1]}</p></details>`).join('')}</div>
      ${ep ? `<div class="kipucu"><span>📬</span><p>Cevabını bulamadığınız bir soru mu var? <a href="mailto:${esc(ep)}?subject=${encodeURIComponent(D().ad)}">${esc(ep)}</a> adresine yazabilirsiniz.</p></div>` : ''}
      ${altGezinti(V[i - 1], V[i + 1])}`;
  }

  /* ---------- uygulamada göster: spot ışıklı tur ---------- */
  function oge(a) {
    const L0 = Array.isArray(a.s) ? a.s : [a.s]; const E = [];
    L0.forEach(s => { let L = []; try { L = [...document.querySelectorAll(s)]; } catch (e) { } if (a.m) L = L.filter(e => e.textContent.includes(a.m)); const e = L.find(e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden'; }); if (e) E.push(e); });
    return E;
  }
  function tur(k) {
    const b = bul(k); if (!b || b.ozel) return;
    kapat(); karsilandi(); turKapat();
    const no = ++T.no, t0 = Date.now();
    if (b.h != null && b.h !== '' && decodeURIComponent(location.hash.slice(1)) !== b.h) location.hash = b.h;
    setTimeout(() => {
      if (no !== T.no) return;
      try { if (b.kur) new Function(b.kur)(); } catch (e) { }
      const bekle = () => {
        if (no !== T.no) return;
        const A = b.adim.filter(a => oge(a).length);
        if (A.length < Math.min(2, b.adim.length) && Date.now() - t0 < 6000) { setTimeout(bekle, 200); return; }
        T.b = b; T.A = A; T.i = 0;
        if (!T.A.length) { T.b = null; ac(b.k); toast('Bu ekran boyutunda resimli anlatım gösteriliyor.'); return; }
        turCiz();
      };
      setTimeout(bekle, b.kur ? (b.bekle || 700) : 250);
    }, 300);
  }
  function turCiz() {
    let o = $('#klvTur');
    if (!o) {
      o = document.createElement('div'); o.id = 'klvTur'; o.className = 'ktur';
      o.innerHTML = '<div class="ktperde"></div><div class="ktisik" id="ktIsik"></div><div class="ktkart" id="ktKart" role="dialog" aria-live="polite"></div>';
      document.body.appendChild(o);
      o.addEventListener('click', e => {
        e.stopPropagation();
        const t = e.target.closest('[data-kt]'); if (!t) return;
        const a = t.dataset.kt;
        if (a === 'kapat') turKapat(); else if (a === 'bitir') turKapat(true); else if (a === 'ileri') turGit(1); else if (a === 'geri') turGit(-1);
        else if (a === 'oku') { const k = T.b && T.b.k; turKapat(); ac(k); }
      });
      o.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); });
      o.addEventListener('pointerdown', e => e.stopPropagation());
      addEventListener('resize', turYer);
      T.iz = setInterval(turYer, 350);
      requestAnimationFrame(() => o.classList.add('acik'));
    }
    const a = T.A[T.i], n = T.A.length, son = T.i === n - 1;
    oge(a).forEach((e, j) => { if (!j) try { e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (x) { } });
    $('#ktKart').innerHTML = `<div class="ktust"><span class="ktno">${T.b.ik} ${esc(T.b.ad)}</span><button class="ktx" data-kt="kapat" aria-label="Turu kapat">✕</button></div>
      <div class="ktbas"><span>${T.i + 1}</span><b>${esc(a.b)}</b></div><p>${esc(a.t)}</p>
      <div class="ktalt"><div class="ktnok">${T.A.map((x, j) => `<i class="${j === T.i ? 'on' : j < T.i ? 'gec' : ''}"></i>`).join('')}</div>
        ${T.i ? '<button class="klvbtn ince kk" data-kt="geri">Geri</button>' : ''}<button class="klvbtn kk" data-kt="${son ? 'bitir' : 'ileri'}">${son ? 'Bitir ✓' : 'İleri →'}</button></div>
      ${son ? `<button class="ktkil" data-kt="oku">📖 Bu konuyu kılavuzda resimli oku</button>` : ''}`;
    const k = $('#ktKart'); k.classList.remove('gir'); void k.offsetWidth; k.classList.add('gir');
    turYer();
  }
  function turYer() {
    if (!T.b || !$('#klvTur')) return;
    const E = oge(T.A[T.i]); if (!E.length) return;
    let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
    E.forEach(e => { const r = e.getBoundingClientRect(); x1 = Math.min(x1, r.left); y1 = Math.min(y1, r.top); x2 = Math.max(x2, r.right); y2 = Math.max(y2, r.bottom); });
    const p = 6, vw = innerWidth, vh = innerHeight;
    x1 = Math.max(4, x1 - p); y1 = Math.max(4, y1 - p); x2 = Math.min(vw - 4, x2 + p); y2 = Math.min(vh - 4, y2 + p);
    const I = $('#ktIsik'); I.style.cssText = `left:${x1}px;top:${y1}px;width:${Math.max(0, x2 - x1)}px;height:${Math.max(0, y2 - y1)}px`;
    const K = $('#ktKart'), kw = K.offsetWidth, kh = K.offsetHeight, g = 14;
    let l, t;
    if (vh - y2 > kh + g * 2) { t = y2 + g; l = (x1 + x2) / 2 - kw / 2; K.dataset.ok = 'ust'; }
    else if (y1 > kh + g * 2) { t = y1 - kh - g; l = (x1 + x2) / 2 - kw / 2; K.dataset.ok = 'alt'; }
    else if (vw - x2 > kw + g * 2) { l = x2 + g; t = (y1 + y2) / 2 - kh / 2; K.dataset.ok = 'sol'; }
    else if (x1 > kw + g * 2) { l = x1 - kw - g; t = (y1 + y2) / 2 - kh / 2; K.dataset.ok = 'sag'; }
    else { l = vw / 2 - kw / 2; t = vh - kh - 16; K.dataset.ok = ''; }
    l = Math.max(10, Math.min(vw - kw - 10, l)); t = Math.max(10, Math.min(vh - kh - 10, t));
    K.style.left = l + 'px'; K.style.top = t + 'px';
    K.style.setProperty('--ok', Math.max(18, Math.min(kw - 18, (x1 + x2) / 2 - l)) + 'px');
    K.style.setProperty('--oky', Math.max(18, Math.min(kh - 18, (y1 + y2) / 2 - t)) + 'px');
  }
  function turGit(d) { T.i = Math.max(0, Math.min(T.A.length - 1, T.i + d)); turCiz(); }
  function turKapat(bitti) {
    if (!bitti) T.no++;
    const o = $('#klvTur'); clearInterval(T.iz); removeEventListener('resize', turYer);
    if (o) { o.classList.remove('acik'); setTimeout(() => o.remove(), 250); }
    if (bitti && T.b) { gorulduYaz(T.b.k); toast(T.b.k === 'basla' ? 'Tur bitti! Diğer konular için ❓ Kılavuz düğmesine basın.' : 'Tur bitti.'); }
    T.b = null;
  }

  /* ---------- yazdırılabilir kılavuz ---------- */
  function yazdir() {
    const w = open('', '_blank'); if (!w) { toast('Açılır pencere engellendi; tarayıcıda bu siteye izin verin.'); return; }
    const d = D(), taban = location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, ''), V = veri();
    const mutlak = u => /^(https?:|data:)/.test(u) ? u : taban + u;
    const bol = V.map((b, i) => {
      if (b.ozel === 'klavye') return `<section><h2>${b.ik} ${i + 1}. ${esc(b.ad)}</h2><table>${(d.tuslar || []).map(t => `<tr><td>${t[0].map(x => `<kbd>${esc(x)}</kbd>`).join(t[1] ? ' ' + esc(t[1]) + ' ' : ' ')}</td><td><b>${esc(t[2])}</b> — ${esc(t[3])}</td></tr>`).join('')}</table></section>`;
      if (b.ozel === 'sss') return `<section><h2>${b.ik} ${i + 1}. ${esc(b.ad)}</h2>${(d.sss || []).map(s => `<h4>${s[0]}</h4><p>${s[1]}</p>`).join('')}</section>`;
      return `<section><h2>${b.ik} ${i + 1}. ${esc(b.ad)}</h2><p class="g">${esc(b.giris)}</p>
        <div class="res"><img src="${mutlak(b.resim)}">${b.adim.map((a, j) => a.kutu ? `<i style="left:${a.kutu[0]}%;top:${a.kutu[1]}%;width:${a.kutu[2]}%;height:${a.kutu[3]}%"></i><span style="left:${a.kutu[0]}%;top:${a.kutu[1]}%">${j + 1}</span>` : '').join('')}</div>
        <ol>${b.adim.map(a => `<li><b>${esc(a.b)}:</b> ${esc(a.t)}</li>`).join('')}</ol>${b.ipucu ? `<p class="ip">💡 ${esc(b.ipucu)}</p>` : ''}</section>`;
    }).join('');
    w.document.write(`<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>${esc(d.ad)} — Kullanım Kılavuzu</title><style>
      @page{size:A4;margin:14mm}body{font-family:"Segoe UI",system-ui,Arial,sans-serif;color:#1d2433;font-size:11pt;line-height:1.45;margin:0 auto;max-width:180mm}
      .kap{text-align:center;padding:36mm 0 16mm;page-break-after:always}.kap .d{width:24mm;height:24mm;border-radius:6mm;overflow:hidden;margin:0 auto 8mm}.kap .d svg{width:100%;height:100%}
      .kap h1{font-size:30pt;margin:0}.kap p{color:#5b6779;font-size:13pt}.ic li{margin:2mm 0}.kap .im{margin-top:18mm;color:#5b6779;font-size:10pt}.kap .im img{height:16mm;display:block;margin:0 auto 3mm}
      section{page-break-before:always}h2{font-size:18pt;border-bottom:2px solid #e4572e;padding-bottom:2mm}.g{color:#334155}
      .res{position:relative;border:1px solid #cbd5e1;border-radius:3mm;overflow:hidden;margin:4mm 0}.res img{display:block;width:100%}
      .res i{position:absolute;border:2.5px solid #f59e0b;border-radius:6px;box-shadow:0 0 0 2px rgba(255,255,255,.7)}
      .res span{position:absolute;transform:translate(-45%,-45%);width:20px;height:20px;border-radius:50%;background:#e4572e;color:#fff;font-weight:800;font-size:10pt;display:grid;place-items:center;border:2px solid #fff}
      ol li{margin:1.5mm 0}.ip{background:#fffbeb;border:1px solid #fde68a;border-radius:3mm;padding:3mm}
      kbd{border:1px solid #94a3b8;border-bottom-width:3px;border-radius:5px;padding:1px 6px;font-family:inherit;background:#f8fafc}table td{padding:2mm;vertical-align:top;border-bottom:1px solid #e2e8f0}h4{margin:5mm 0 1mm}
      *{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>
      <div class="kap"><div class="d">${logo()}</div><h1>${esc(d.ad)}</h1><p>Kullanım Kılavuzu</p><ol class="ic" style="text-align:left;display:inline-block;margin-top:12mm">${V.map(b => `<li>${b.ik} ${esc(b.ad)}</li>`).join('')}</ol>
      ${d.imza ? `<div class="im"><img src="${mutlak(d.imza)}" alt="">${esc(d.imzaYazi || 'Uygulamalar İsa YALÇIN tarafından hazırlanmıştır.')}</div>` : ''}</div>${bol}
      <script>Promise.all([...document.images].map(i=>i.complete?1:new Promise(r=>{i.onload=i.onerror=r}))).then(()=>setTimeout(()=>print(),300))<\/script></body></html>`);
    w.document.close();
  }

  /* ---------- ilk ziyaret karşılama kartı ---------- */
  function karsila() {
    if (oku('kilavuzGordu') || !D() || !turkce()) return;
    if (/[?&](kilavuz|paylasim|share-target)=/.test(location.search)) return;
    const d = document.createElement('div'); d.id = 'klvHos'; d.className = 'klvhos'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Hoş geldiniz');
    d.innerHTML = `<button class="ktx" data-kh="kapat" aria-label="Kapat">✕</button><div class="khel">👋</div><b>${esc(D().ad)}'${D().ek || 'ne'} hoş geldiniz!</b><p>Ekranı bir dakikada tanıtalım mı? Resimli kılavuza da istediğiniz an <b>❓ Kılavuz</b> düğmesinden ulaşabilirsiniz.</p>
      <div class="khb"><button class="klvbtn" data-kh="tur">▶ Tanıtım turu</button><button class="klvbtn ince" data-kh="ac">📖 Kılavuz</button><button class="klvbtn bos" data-kh="kapat">Daha sonra</button></div>`;
    d.addEventListener('click', e => { const t = e.target.closest('[data-kh]'); if (!t) return; const a = t.dataset.kh; if (a === 'tur') tur('basla'); else if (a === 'ac') ac(); else karsilandi(); });
    document.body.appendChild(d);
  }

  /* ---------- klavye ---------- */
  document.addEventListener('keydown', e => {
    const yazi = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.nodeName || '') || e.target.isContentEditable;
    if ($('#klvTur')) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); turKapat(); }
      else if (e.key === 'ArrowRight' || (e.key === 'Enter' && !/BUTTON/.test(e.target.nodeName))) { e.preventDefault(); e.stopPropagation(); T.i < T.A.length - 1 ? turGit(1) : turKapat(true); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); turGit(-1); }
      else if (e.key === ' ') { e.preventDefault(); e.stopPropagation(); }
      return;
    }
    if ($('#kilavuz.acik')) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); kapat(); return; }
      if (yazi) return;
      e.stopPropagation();
      if (S.bolum && !bul(S.bolum).ozel && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); adim(S.adim + (e.key === 'ArrowRight' ? 1 : -1)); }
      if (e.key === ' ' && S.bolum && !bul(S.bolum).ozel && !/BUTTON|SUMMARY/.test(e.target.nodeName)) { e.preventDefault(); oynaDegis(); }
      return;
    }
    if (!turkce()) return;
    if (e.key === 'F1' || (e.key === '?' && !yazi)) { e.preventDefault(); e.stopPropagation(); ac(); }
  }, true);

  window.Kilavuz = { ac, kapat, tur, toast };

  /* açılış: ?kilavuz=1 / ?kilavuz=bolum ya da #kilavuz/bolum adresi kılavuzu açar */
  const basla = () => {
    const q = location.search.match(/[?&]kilavuz=([\w-]*)/), h = location.hash.match(/^#kilavuz\/?([\w-]*)/);
    if (q || h) { const k = (q && q[1]) || (h && h[1]); if (h) history.replaceState(null, '', location.pathname + location.search); setTimeout(() => ac(k && k !== '1' ? k : null), 400); }
    else setTimeout(karsila, 1600);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla); else basla();
})();
