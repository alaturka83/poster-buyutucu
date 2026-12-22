#!/usr/bin/env python3
"""Atölye kullanım kılavuzlarının ekran görüntülerini ve veri dosyalarını üretir.

Kullanım:
    python3 araclar/kilavuz_resim.py            # dört uygulama
    python3 araclar/kilavuz_resim.py poster     # yalnız Poster Büyütücü
    python3 araclar/kilavuz_resim.py ses        # yalnız Ses Atölyesi
    python3 araclar/kilavuz_resim.py takvim     # yalnız Fotoğraflı Takvim
    python3 araclar/kilavuz_resim.py pano       # yalnız Pano Yazısı Atölyesi

Gerekenler (bir kez):
    pip install playwright pillow
    python3 -m playwright install chromium

Ne yapar:
- araclar/kilavuz_<uygulama>.json dosyasındaki her bölümü gerçek uygulamada açar,
- ekran görüntüsünü <uygulama>/kilavuz/<bölüm>.webp olarak kaydeder,
- her adımın ekrandaki yerini (yüzde olarak) ölçer ve <uygulama>/kilavuz/veri.js dosyasına yazar.
Arayüz ya da kılavuz metni değiştiğinde bu betiği çalıştırıp değişen dosyaları GitHub'a gönderin.
"""
import functools, hashlib, http.server, io, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright
from PIL import Image

K = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # depo kökü
ORNEK = os.path.join(K, 'araclar', 'ornek')
W, H = 1400, 860
GIZLE = '#toast,.toast,#klvToast,#klvHos{display:none!important}'

class Sessiz(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

OLC = """(adimlar) => adimlar.map(a => {
  const S = Array.isArray(a.s) ? a.s : (a.s ? [a.s] : []); let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9, var_ = false;
  S.forEach(s => { let E = []; try { E = [...document.querySelectorAll(s)]; } catch (e) { } if (a.m) E = E.filter(e => e.textContent.includes(a.m)); const e = E.find(e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; }); if (!e) return;
    let r = e.getBoundingClientRect(); r = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    for (let u = e.parentElement; u && u !== document.body; u = u.parentElement) { const o = getComputedStyle(u).overflowY; if (/auto|scroll|hidden/.test(o)) { const q = u.getBoundingClientRect(); r.left = Math.max(r.left, q.left); r.top = Math.max(r.top, q.top); r.right = Math.min(r.right, q.right); r.bottom = Math.min(r.bottom, q.bottom); } }
    if (r.right - r.left < 2 || r.bottom - r.top < 2) return; x1 = Math.min(x1, r.left); y1 = Math.min(y1, r.top); x2 = Math.max(x2, r.right); y2 = Math.max(y2, r.bottom); var_ = true; });
  if (!var_) return null;
  const vw = innerWidth, vh = innerHeight; x1 = Math.max(0, x1); y1 = Math.max(0, y1); x2 = Math.min(vw, x2); y2 = Math.min(vh, y2);
  if (x2 - x1 < 2 || y2 - y1 < 2) return null;
  const y = v => Math.round(v * 10000) / 100;
  return [y(x1 / vw), y(y1 / vh), y((x2 - x1) / vw), y((y2 - y1) / vh)];
})"""


def uret(br, adres, uyg):
    icerik = json.load(open(os.path.join(K, 'araclar', 'kilavuz_%s.json' % uyg), encoding='utf8'))
    hedef = os.path.join(K, icerik['sayfa'].strip('/'), 'kilavuz')
    os.makedirs(hedef, exist_ok=True)
    hatalar, eksik = [], 0
    for b in icerik['bolumler']:
        if b.get('ozel'):
            continue
        bw, bh = b.get('boy', [W, H])
        ctx = br.new_context(viewport={'width': bw, 'height': bh}, device_scale_factor=1.5, locale='tr-TR', service_workers='block')
        pg = ctx.new_page()
        pg.add_init_script("try{localStorage.setItem('%s.kilavuzGordu','1')}catch(e){}" % icerik['anahtar'])
        pg.on('pageerror', lambda e, k=b['k']: hatalar.append(k + ': ' + str(e)))
        pg.goto(adres + icerik['sayfa'] + ('#' + b['h'] if b.get('h') else ''))
        pg.wait_for_timeout(2200)
        pg.mouse.move(bw - 2, bh - 2)
        for secici, dosyalar in (b.get('dosyalar') or {}).items():
            pg.set_input_files(secici, [os.path.join(ORNEK, d) for d in dosyalar])
            pg.wait_for_timeout(600)
        if b.get('kur'):
            pg.evaluate('k => new Function(k)()', b['kur'])
        if b.get('ekranKur'):
            pg.evaluate('k => new Function(k)()', b['ekranKur'])
        pg.wait_for_timeout(b.get('bekle', 1200) + 600)
        pg.add_style_tag(content=GIZLE)
        pg.wait_for_timeout(250)
        kutu = pg.evaluate(OLC, b['adim'])
        for a, k in zip(b['adim'], kutu):
            a['kutu'] = k
            if k is None:
                eksik += 1
                print('  ! bulunamadı:', b['k'], '→', a['b'])
        png = pg.screenshot()
        dosya = os.path.join(hedef, b['k'] + '.webp')
        Image.open(io.BytesIO(png)).convert('RGB').save(dosya, 'WEBP', quality=74, method=6)
        b['boy'] = [bw, bh]
        b['resim'] = 'kilavuz/%s.webp?v=%s' % (b['k'], hashlib.md5(open(dosya, 'rb').read()).hexdigest()[:8])
        print('✓', uyg, b['k'], os.path.getsize(dosya) // 1024, 'KB')
        ctx.close()
    # tarayıcıya gidecek veri: üretim alanlarını çıkar
    for b in icerik['bolumler']:
        for alan in ('ekranKur', 'dosyalar'):
            b.pop(alan, None)
    veri = {k: v for k, v in icerik.items() if not k.startswith('_') and k != 'sayfa'}
    veri['boyut'] = [W, H]
    with open(os.path.join(hedef, 'veri.js'), 'w', encoding='utf8') as f:
        f.write('/* %s kullanım kılavuzu verisi. Bu dosya araclar/kilavuz_resim.py ile üretilir;\n   metni araclar/kilavuz_%s.json dosyasında değiştirin. */\n' % (icerik['ad'], uyg))
        f.write('window.KILAVUZ=' + json.dumps(veri, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('→', os.path.relpath(os.path.join(hedef, 'veri.js'), K), 'yazıldı.', ('Sayfa hataları: ' + '; '.join(hatalar)) if hatalar else '', ('(%d adım bulunamadı)' % eksik) if eksik else '')


if __name__ == '__main__':
    secim = sys.argv[1:] or ['poster', 'ses', 'takvim', 'pano']
    sunucu = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Sessiz, directory=K))
    threading.Thread(target=sunucu.serve_forever, daemon=True).start()
    adres = 'http://127.0.0.1:%d/' % sunucu.server_address[1]
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path=os.environ.get('KILAVUZ_TARAYICI') or None)   # KILAVUZ_TARAYICI: kurulu Chrome'un yolu (isteğe bağlı)
        for uyg in secim:
            uret(br, adres, uyg)
        br.close()
    sunucu.shutdown()
