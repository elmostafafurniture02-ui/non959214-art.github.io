// صفحة بحث بكود المنتج — أداة خاصة لصاحبة المتجر، مش مربوطة بمنيو الموقع.
//
// الصفحة بتتولّد من نفس مصدر بيانات المتجر (docs/products.json) عشان تفضل
// مطابقة للمتجر بعد أي إضافة أو تعديل. البيانات بتتحط جوّه الصفحة نفسها،
// فالبحث بيحصل على طول من غير أي طلب شبكة.
//
// بتتنفّذ مع البناء (scripts/build) وجوّه cf-build كمان، فأي نشر بيحدّثها.
import fs from 'node:fs';
import path from 'node:path';

// أسماء الأقسام — نفس اللي في src/data.ts. لو ملف البيانات فيه أقسام بنستخدمها.
const FALLBACK_CATEGORIES = {
    '720': 'مطبخ',
    '721': 'سفره',
    '722': 'نوم',
    '723': 'نوم اطفال',
    '724': 'ركنه',
    '725': 'انتريه',
    '727': 'وحدات تخزين',
    '728': 'مكتب',
};

const FONT_FILES = [
    'cairo-arabic-400.woff2',
    'cairo-latin-400.woff2',
    'cairo-arabic-600.woff2',
    'cairo-latin-600.woff2',
    'cairo-arabic-700.woff2',
    'cairo-latin-700.woff2',
];

const FONT_FACES = [
    ['cairo-arabic-400.woff2', 400, 'U+0600-06FF, U+0750-077F, U+0870-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC'],
    ['cairo-latin-400.woff2', 400, 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'],
    ['cairo-arabic-600.woff2', 600, 'U+0600-06FF, U+0750-077F, U+0870-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC'],
    ['cairo-latin-600.woff2', 600, 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'],
    ['cairo-arabic-700.woff2', 700, 'U+0600-06FF, U+0750-077F, U+0870-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC'],
    ['cairo-latin-700.woff2', 700, 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'],
];

const CSS = `
@font-face{font-family:Cairo;src:url(/fonts/cairo-arabic-400.woff2) format("woff2");font-weight:400;font-display:swap;unicode-range:${FONT_FACES[0][2]}}
@font-face{font-family:Cairo;src:url(/fonts/cairo-latin-400.woff2) format("woff2");font-weight:400;font-display:swap;unicode-range:${FONT_FACES[1][2]}}
@font-face{font-family:Cairo;src:url(/fonts/cairo-arabic-600.woff2) format("woff2");font-weight:600;font-display:swap;unicode-range:${FONT_FACES[2][2]}}
@font-face{font-family:Cairo;src:url(/fonts/cairo-latin-600.woff2) format("woff2");font-weight:600;font-display:swap;unicode-range:${FONT_FACES[3][2]}}
@font-face{font-family:Cairo;src:url(/fonts/cairo-arabic-700.woff2) format("woff2");font-weight:700;font-display:swap;unicode-range:${FONT_FACES[4][2]}}
@font-face{font-family:Cairo;src:url(/fonts/cairo-latin-700.woff2) format("woff2");font-weight:700;font-display:swap;unicode-range:${FONT_FACES[5][2]}}
:root{--bg:#0d0d0f;--card:#1c1c1e;--card2:#16161a;--line:rgba(255,255,255,.09);--ink:#ececee;--ink2:rgba(236,236,238,.62);--gold:#d4b87f;--goldb:#f5d34a}
*{box-sizing:border-box}
html,body{margin:0}
body{background:var(--bg);color:var(--ink);font-family:Cairo,system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;font-size:15px;line-height:1.7;-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%}
img{display:block;max-width:100%}
.wrap{max-width:520px;margin:0 auto;padding:14px 14px calc(24px + env(safe-area-inset-bottom))}
.bar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:2px 2px 12px}
.brand{display:inline-flex;align-items:center;gap:8px;font-weight:700;font-size:15px;color:var(--ink);text-decoration:none;min-width:0}
.brand img{height:34px;width:auto}
.brand span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tag{color:var(--gold);font-size:12.5px;border:1px solid rgba(212,184,127,.4);border-radius:9px;padding:2px 10px;white-space:nowrap}
.field{position:relative}
.cam{position:absolute;inset-inline-end:8px;top:50%;transform:translateY(-50%);width:46px;height:46px;padding:0;border-radius:13px;border:1px solid rgba(212,184,127,.55);background:linear-gradient(180deg,#e8d3a4,#cdae72);color:#211a0c;display:flex;align-items:center;justify-content:center;cursor:pointer}
.cam:active{transform:translateY(-50%) scale(.96)}
#q{width:100%;height:62px;padding:0 46px 0 62px;border:1.5px solid var(--line);border-radius:16px;background:var(--card2);color:var(--ink);font-family:inherit;font-size:22px;font-weight:700;letter-spacing:.5px;outline:none;transition:border-color .15s,background .15s;-webkit-appearance:none;appearance:none}
#q::placeholder{color:rgba(236,236,238,.34);font-weight:400;font-size:16px;letter-spacing:0}
#q:focus{border-color:var(--gold);background:#191a1e}
#q::-webkit-search-cancel-button{-webkit-appearance:none;appearance:none}
.clear{position:absolute;inset-inline-start:8px;top:50%;transform:translateY(-50%);width:38px;height:38px;border:0;border-radius:10px;background:transparent;color:var(--ink2);font-size:17px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center}
.clear:active{background:rgba(255,255,255,.08)}
.count{color:var(--ink2);font-size:12.5px;padding:8px 4px 0}
main{padding-top:12px}
.card{background:var(--card);border:1px solid var(--line);border-radius:20px;overflow:hidden}
.shot{background:#101012;position:relative}
.shot img{width:100%;aspect-ratio:1/1;object-fit:cover}
.shot.contain img{object-fit:contain}
.thumbs{display:flex;gap:6px;padding:8px;overflow-x:auto;background:#121214;border-top:1px solid var(--line)}
.thumbs button{padding:0;border:1.5px solid transparent;border-radius:10px;background:none;overflow:hidden;flex:0 0 auto;cursor:pointer;line-height:0}
.thumbs button.on{border-color:var(--gold)}
.thumbs img{width:54px;height:54px;object-fit:cover;border-radius:8px}
.meta{padding:12px 14px 4px;display:flex;flex-direction:column;gap:6px}
.coderow{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.code{background:rgba(212,184,127,.14);border:1px solid rgba(212,184,127,.42);color:var(--gold);border-radius:9px;padding:2px 10px;font-size:13.5px;font-weight:700;letter-spacing:.6px;direction:ltr}
.sec{background:rgba(255,255,255,.06);border:1px solid var(--line);color:var(--ink2);border-radius:9px;padding:2px 10px;font-size:12.5px}
h1{margin:0;font-size:21px;font-weight:700;line-height:1.4}
.price{display:flex;align-items:baseline;gap:8px;color:var(--goldb);font-weight:700;font-size:19px;padding-top:2px}
.price small{color:var(--ink2);font-weight:400;font-size:12.5px}
.noprice{color:var(--ink2);font-size:13.5px}
.acts{display:flex;gap:8px;padding:12px 14px 14px;flex-wrap:wrap}
.btn{flex:1 1 auto;min-height:50px;display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:14px;border:1px solid var(--line);font-family:inherit;font-size:15px;font-weight:700;cursor:pointer;text-decoration:none;color:var(--ink);background:transparent;padding:0 14px}
.btn.gold{background:var(--goldb);color:#241c05;border-color:var(--goldb)}
.btn:active{transform:scale(.99)}
.empty{background:var(--card2);border:1px solid var(--line);border-radius:18px;padding:26px 18px;text-align:center}
.empty b{display:block;font-size:19px;margin-bottom:4px}
.empty span{color:var(--ink2);font-size:13.5px}
.empty .q{color:var(--gold);font-weight:700;direction:ltr;display:inline-block}
.list{display:flex;flex-direction:column;gap:8px}
.tiles{display:flex;flex-direction:column;gap:10px}
.tile{padding:0;border:0;background:#101012;border-radius:18px;overflow:hidden;cursor:pointer;display:block;width:100%;line-height:0;box-shadow:0 2px 14px rgba(0,0,0,.35)}
.tile img{width:100%;height:auto;display:block}
.tile:active{transform:scale(.995)}
@media(min-width:700px){.tiles{display:grid;grid-template-columns:1fr 1fr;gap:12px}}
.sheet{position:fixed;inset:0;background:#0d0d0f;z-index:50;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:10px 10px calc(24px + env(safe-area-inset-bottom))}
.sheet .card{max-width:660px;margin:0 auto}
.sheet .shot img{aspect-ratio:auto;height:auto;object-fit:contain}
.sheet-x{position:fixed;top:12px;inset-inline-start:12px;z-index:60;width:42px;height:42px;border-radius:50%;border:0;background:rgba(255,255,255,.16);color:#fff;font-size:18px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center}
.row{display:flex;align-items:center;gap:10px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:8px;text-align:start;font-family:inherit;color:inherit;cursor:pointer;width:100%}
.row img{width:56px;height:56px;border-radius:10px;object-fit:cover;flex:0 0 auto;background:#101012}
.row .t{min-width:0;flex:1}
.row .t b{display:block;font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row .t i{font-style:normal;color:var(--ink2);font-size:12.5px}
.toast{position:fixed;inset-inline:0;bottom:calc(18px + env(safe-area-inset-bottom));display:flex;justify-content:center;pointer-events:none;opacity:0;transition:opacity .18s}
.toast.on{opacity:1}
.toast span{background:#f5d34a;color:#241c05;font-weight:700;font-size:14px;border-radius:12px;padding:10px 18px;box-shadow:0 8px 24px rgba(0,0,0,.4)}
@media (prefers-reduced-motion:no-preference){.card{animation:pop .16s ease-out}}
@keyframes pop{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
`;

const CLIENT_JS = `
(function () {
  var DATA = JSON.parse(document.getElementById('lookup-data').textContent);
  var ITEMS = DATA.items, CATS = DATA.cats;
  var q = document.getElementById('q');
  var out = document.getElementById('out');
  var clearBtn = document.getElementById('clear');
  var count = document.getElementById('count');
  var toastEl = null, toastTimer = null;

  // خريطة الكلمات المترابطة — q: الكلمات اللي بتتكتب، m: الكلمات اللي بتتطابق كمان.
  // عشان تزوّدي كلمة: ضيفيها في q في سطر جديد، وحطي في m كل الكلمات اللي المفروض تظهر معاها.
  var SYNONYMS = [
    { q: ['تسريحه'], m: ['تسريحه', 'مرايه', 'دريسنج', 'كونسول'] },
    { q: ['مرايه'], m: ['مرايه', 'تسريحه', 'دريسنج', 'كونسول'] },
    { q: ['دولاب', 'دواليب'], m: ['دولاب', 'دواليب', 'دريسنج', 'تسريحه'] },
    { q: ['خزانه', 'كبت'], m: ['خزانه', 'كبت', 'دولاب', 'دواليب'] },
    { q: ['مكتب'], m: ['مكتب', 'مكتبه', 'مذاكره', 'دراسه'] },
    { q: ['مذاكره', 'دراسه'], m: ['مذاكره', 'دراسه', 'مكتب', 'مكتبه'] },
    { q: ['سرير'], m: ['سرير', 'سراير'] },
    { q: ['ركنه'], m: ['ركنه', 'ركن'] },
    { q: ['انتريه'], m: ['انتريه', 'صالون', 'كنبه'] },
    { q: ['صالون'], m: ['صالون', 'انتريه'] },
    { q: ['مطبخ'], m: ['مطبخ', 'مطابخ'] },
    { q: ['سفره'], m: ['سفره', 'طاوله'] },
    { q: ['جزامه'], m: ['جزامه', 'شوز', 'احذيه'] },
    { q: ['شوز', 'احذيه'], m: ['شوز', 'احذيه', 'جزامه'] },
    { q: ['ديكور'], m: ['ديكور', 'ديكورات'] }
  ];
  var SYN = null;
  function buildSyn() {
    if (SYN) return SYN;
    SYN = {};
    SYNONYMS.forEach(function (g) {
      var ms = g.m.map(function (w) { var t = tok(w); return t[0] || ''; }).filter(Boolean);
      g.q.forEach(function (w) {
        var key = tok(w)[0]; if (!key) return;
        var cur = SYN[key] || (SYN[key] = []);
        ms.forEach(function (x) { if (cur.indexOf(x) < 0) cur.push(x); });
      });
    });
    return SYN;
  }

  var byKey = {};
  function addKey(k, it) { if (!k) return; (byKey[k] || (byKey[k] = [])).push(it); }
  ITEMS.forEach(function (it) {
    var idKey = it.i.replace(/[^a-z0-9]/g, '');
    addKey(idKey, it);
    var num = idKey.replace(/^[a-z]+/, '');
    addKey(num, it);
  });

  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[\\u0660-\\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\\u06f0-\\u06f9]/g, function (d) { return String(d.charCodeAt(0) - 0x06f0); })
      .replace(/[^a-z0-9]/g, '');
  }
  function canon(s) {
    return String(s || '').toLowerCase()
      .replace(/[\\u064b-\\u0652\\u0670\\u0640]/g, '')
      .replace(/[\\u0660-\\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\\u06f0-\\u06f9]/g, function (d) { return String(d.charCodeAt(0) - 0x06f0); })
      .replace(/[\\u0623\\u0625\\u0622\\u0671]/g, '\\u0627')
      .replace(/\\u0649/g, '\\u064a')
      .replace(/\\u0626/g, '\\u064a')
      .replace(/\\u0624/g, '\\u0648')
      .replace(/\\u0629/g, '\\u0647')
      .replace(/\\u0627\\u064a/g, '\\u0627')
      .replace(/[^\\u0600-\\u06ff0-9a-z]+/g, ' ')
      .trim();
  }
  function noZeros(s) { return s.replace(/^0+(?=\\d)/, ''); }
  function codeOf(it) { return it.i.replace(/[^0-9a-z]/gi, '').toUpperCase(); }
  function secName(id) { return CATS[id] || ''; }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function toast(msg) {
    if (!toastEl) { toastEl = el('div', 'toast'); toastEl.appendChild(el('span')); document.body.appendChild(toastEl); }
    toastEl.firstChild.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 1600);
  }
  function linkFor(it) { return location.origin + '/product/' + it.i; }

  function copyLink(it) {
    var url = linkFor(it);
    var done = function () { toast('اتنسخ اللينك'); };
    var fail = function () {
      var ta = el('textarea'); ta.value = url;
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('مقدرتش أنسخ — اللينك: ' + url); }
      document.body.removeChild(ta);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, fail);
    } else { fail(); }
  }

  function card(it) {
    var c = el('article', 'card');
    var shot = el('div', 'shot' + (it.fit === 'contain' ? ' contain' : ''));
    var img = el('img'); img.src = it.img; img.alt = it.n; img.decoding = 'async';
    shot.appendChild(img);
    c.appendChild(shot);

    var photos = (it.ph && it.ph.length ? it.ph : [it.img]).filter(function (p, i, a) { return a.indexOf(p) === i; });
    if (photos.length > 1) {
      var strip = el('div', 'thumbs');
      photos.forEach(function (p, idx) {
        var b = el('button'); b.type = 'button';
        if (idx === 0) b.className = 'on';
        var t = el('img'); t.src = p; t.alt = ''; t.loading = 'lazy';
        b.appendChild(t);
        b.addEventListener('click', function () {
          img.src = p;
          Array.prototype.forEach.call(strip.children, function (x) { x.className = ''; });
          b.className = 'on';
        });
        strip.appendChild(b);
      });
      c.appendChild(strip);
    }

    var meta = el('div', 'meta');
    var coderow = el('div', 'coderow');
    coderow.appendChild(el('span', 'code', codeOf(it)));
    if (secName(it.c)) coderow.appendChild(el('span', 'sec', secName(it.c)));
    meta.appendChild(coderow);
    meta.appendChild(el('h1', null, it.n));
    var price = it.p || it.ps || '';
    if (price) {
      var pr = el('div', 'price');
      pr.appendChild(el('span', null, price));
      if (it.ps && it.ps !== price) pr.appendChild(el('small', null, it.ps));
      meta.appendChild(pr);
    }
    // مفيش أي سطر عن السعر: المتجر مابيعرضش أسعار، فالكارت بيقف على الكود والقسم والاسم.
    c.appendChild(meta);

    var acts = el('div', 'acts');
    var copy = el('button', 'btn gold', 'انسخ لينك المنتج'); copy.type = 'button';
    copy.addEventListener('click', function () { copyLink(it); });
    acts.appendChild(copy);
    var open = el('a', 'btn', 'افتح صفحة المنتج');
    open.href = '/product/' + it.i;
    acts.appendChild(open);
    c.appendChild(acts);
    return c;
  }

  var TINDEX = null;
  function tok(s) {
    var c = canon(s); if (!c) return [];
    return c.split(' ').filter(Boolean).map(function (w) {
      if (w.length > 5 && '\\u0648\\u0628\\u0644\\u0643\\u0641'.indexOf(w.charAt(0)) >= 0 && w.slice(1, 3) === '\\u0627\\u0644') w = w.slice(3);
      return (w.length > 3 && w.slice(0, 2) === '\\u0627\\u0644') ? w.slice(2) : w;
    });
  }
  function buildIndex() {
    if (TINDEX) return TINDEX;
    TINDEX = ITEMS.map(function (it) {
      var txt = it.n + ' ' + (it.d || '') + ' ' + secName(it.c) + ' ' + codeOf(it) + ' ' + ((it.cols || []).join(' '));
      return { it: it, toks: tok(txt), name: canon(it.n) };
    });
    return TINDEX;
  }
  function codeNum(it) { var m = it.i.match(/(\\d+)/); return m ? parseInt(m[1], 10) : 0; }
  function tokMatch(t, w) {
    if (t === w) return true;
    if (w.length >= 4 && t.indexOf(w) === 0) return true;
    if (t.length >= 4 && w.indexOf(t) === 0) return true;
    return false;
  }
  function textHits(raw) {
    var qq = canon(raw); if (!qq) return [];
    var qt = tok(raw); if (!qt.length) return [];
    var syn = buildSyn();
    var alts = qt.map(function (w) { var e = syn[w]; return e && e.length ? [w].concat(e) : [w]; });
    var idx = buildIndex(), res = [];
    idx.forEach(function (e) {
      for (var i = 0; i < alts.length; i++) {
        var ok = false;
        for (var j = 0; j < e.toks.length && !ok; j++) {
          for (var k = 0; k < alts[i].length; k++) {
            if (tokMatch(e.toks[j], alts[i][k])) { ok = true; break; }
          }
        }
        if (!ok) return;
      }
      var sc = e.name.indexOf(qq) >= 0 ? 0 : (e.name.indexOf(qt[0]) >= 0 ? 1 : 2);
      res.push({ it: e.it, s: sc });
    });
    res.sort(function (a, b) { return a.s - b.s || codeNum(a.it) - codeNum(b.it); });
    return res.map(function (r) { return r.it; });
  }

  function closeSheet() {
    var s = document.querySelector('.sheet');
    if (s && s.parentNode) s.parentNode.removeChild(s);
    document.documentElement.style.overflow = '';
  }

  function openItem(it) {
    var ov = el('div', 'sheet');
    var x = el('button', 'sheet-x', '\u2715'); x.type = 'button';
    x.setAttribute('aria-label', 'قفل');
    x.addEventListener('click', closeSheet);
    ov.appendChild(x);
    ov.appendChild(card(it));
    ov.addEventListener('click', function (e) { if (e.target === ov) closeSheet(); });
    document.body.appendChild(ov);
    document.documentElement.style.overflow = 'hidden';
  }

  // النتايج: صور كبيرة تحت بعض من غير أي كلام. الاسم والكود بيظهروا لما تتفتح الصورة.
  function rows(list) {
    var box = el('div', 'tiles');
    list.slice(0, 60).forEach(function (it) {
      var b = el('button', 'tile'); b.type = 'button';
      b.setAttribute('aria-label', it.n);
      var im = el('img'); im.src = it.img; im.alt = it.n; im.loading = 'lazy'; im.decoding = 'async';
      b.appendChild(im);
      b.addEventListener('click', function () { openItem(it); });
      box.appendChild(b);
    });
    if (list.length > 60) box.appendChild(el('div', 'count', 'لسه فيه ' + (list.length - 60) + ' نتيجة — ضيّق البحث بكلمة تانية.'));
    return box;
  }

  function notFound(typed) {
    var e = el('div', 'empty');
    e.appendChild(el('b', null, 'مفيش حاجة بالاسم ده'));
    var s = el('span');
    s.appendChild(document.createTextNode('مفيش نتيجة لـ '));
    s.appendChild(el('span', 'q', typed));
    s.appendChild(document.createTextNode('. جرّب كلمة تانية زي «دولاب» أو «سرير»، أو اكتب الكود كامل زي MOS1846.'));
    e.appendChild(s);
    return e;
  }

  function show(list) {
    count.textContent = list.length === 1 ? ('قسم ' + (secName(list[0].c) || 'المتجر')) : list.length + ' نتيجة';
    if (list.length === 1) out.appendChild(card(list[0]));
    else out.appendChild(rows(list));
  }

  function render() {
    var typed = q.value.trim();
    var k = norm(typed);
    clearBtn.hidden = !typed;
    out.textContent = '';
    if (!typed) { count.textContent = ITEMS.length + ' موديل في المتجر'; return; }

    // ١) بحث بالكود — زي الأول بالظبط
    var hits = k ? (byKey[k] || byKey[noZeros(k)] || []) : [];
    if (!hits.length && k) {
      // لو بعتت رسالة فيها الكود جوّه كلام، بندوّر على أول رقم فيها.
      var m = k.match(/(?:mos)?(\\d{2,4})/);
      if (m) hits = byKey[m[1]] || byKey[noZeros(m[1])] || [];
    }
    if (hits.length) { show(hits); return; }

    // ٢) بحث بالكلام — اسم المنتج ووصفه وقسمه ولونه
    var txt = textHits(typed);
    if (txt.length) { show(txt); return; }

    // ٣) لو الرقم جزء من كود
    if (k) {
      var sub = ITEMS.filter(function (it) {
        var idKey = it.i.replace(/[^a-z0-9]/g, '');
        return k.length >= 2 && (idKey.indexOf(k) >= 0 || idKey.replace(/^[a-z]+/, '').indexOf(k) === 0);
      });
      if (sub.length) { show(sub); return; }
    }
    count.textContent = 'مفيش نتيجة';
    out.appendChild(notFound(typed));
  }

  q.addEventListener('input', render);
  q.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); q.blur(); }
    if (e.key === 'Escape') { q.value = ''; render(); }
  });
  clearBtn.addEventListener('click', function () { q.value = ''; render(); q.focus(); });

  // بحث بالصورة: نفس شيت الاختيار (كاميرا/استوديو) اللي في الرئيسية
  var camBtn = document.getElementById('cam');
  if (camBtn) camBtn.addEventListener('click', function () {
    if (window.StorePhotoPick) window.StorePhotoPick.open();
    else location.href = '/photo-search/';
  });
  render();
  q.focus();
})();
`;

function loadProducts(root) {
    const candidates = [path.join(root, 'docs/products.json'), path.join(root, 'products.json')];
    for (const file of candidates) {
        if (!fs.existsSync(file)) continue;
        const json = JSON.parse(fs.readFileSync(file, 'utf8'));
        const products = Array.isArray(json) ? json : json.products;
        if (Array.isArray(products) && products.length) return { products, categories: json.categories };
    }
    throw new Error('مفيش products.json فيه منتجات');
}

function buildData(products, categoriesFromFile) {
    const cats = { ...FALLBACK_CATEGORIES };
    if (Array.isArray(categoriesFromFile)) {
        for (const c of categoriesFromFile) if (c && c.id && c.name) cats[String(c.id)] = String(c.name);
    }
    const items = products.map((p) => ({
        i: String(p.id),
        n: String(p.name || ''),
        c: String(p.categoryId || ''),
        img: String(p.image || (Array.isArray(p.photos) && p.photos[0]) || ''),
        ph: Array.isArray(p.photos) ? p.photos.map(String) : [],
        p: String(p.priceLabel || ''),
        ps: String(p.priceShort || ''),
        pn: String(p.priceNote || ''),
        d: (String(p.short || '') + ' ' + String(p.long || '')).slice(0, 260),
        cols: Array.isArray(p.colors) ? p.colors.map(String) : [],
        fit: p.fit === 'contain' ? 'contain' : '',
    }));
    return { cats, items };
}

function renderPage(data) {
    const json = JSON.stringify(data).replace(/</g, '\\u003c');
    return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#0d0d0f" />
<meta name="description" content="اكتب اسم المنتج أو الكود تشوف صورته وقسمه على طول. موبيليات المصطفى." />
<meta property="og:type" content="website" />
<meta property="og:title" content="بحث بالكود | موبيليات المصطفى" />
<meta property="og:description" content="اكتب كود الموديل تشوف صورته وقسمه على طول." />
<meta property="og:locale" content="ar_EG" />
<meta property="og:image" content="/photos/hero-living-room.jpg" />
<meta property="og:url" content="https://elmostafa-furniture.pages.dev/lookup/" />
<link rel="canonical" href="https://elmostafa-furniture.pages.dev/lookup/" />
<link rel="manifest" href="/manifest.webmanifest" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-title" content="بحث بالكود" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<title>بحث بالكود | موبيليات المصطفى</title>
<style>${CSS}</style>
</head>
<body>
<div class="wrap">
  <div class="bar">
    <a class="brand" href="/"><img src="/photos/logo.webp" alt="" /><span>موبيليات المصطفى</span></a>
    <span class="tag">بحث المنتجات</span>
  </div>
  <div class="field">
    <input id="q" type="search" inputmode="text" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" placeholder="اكتب اسم المنتج أو الكود…" aria-label="اسم المنتج أو الكود" />
    <button id="clear" class="clear" type="button" aria-label="مسح" hidden>&#10005;</button>
    <button id="cam" class="cam" type="button" aria-label="دوّر بصورة: كاميرا أو استوديو" title="دوّر بصورة">
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.2a2 2 0 0 0 1.7-.95l.5-.8A1.6 1.6 0 0 1 10.2 3.5h3.6a1.6 1.6 0 0 1 1.3.75l.5.8A2 2 0 0 0 17.3 6h1.2A2.5 2.5 0 0 1 21 8.5v8A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z"/><circle cx="12" cy="12.4" r="3.6"/></svg>
    </button>
  </div>
  <div class="count" id="count"></div>
  <main id="out"></main>
</div>
<script id="lookup-data" type="application/json">${json}</script>
<script src="/photo-pick.js" defer></script>
<script>${CLIENT_JS}</script>
</body>
</html>
`;
}

export function genLookup(root = process.cwd()) {
    const { products, categories } = loadProducts(root);
    const data = buildData(products, categories);

    const fontDir = path.join(root, 'docs/fonts');
    fs.mkdirSync(fontDir, { recursive: true });
    for (const f of FONT_FILES) {
        const src = path.join(root, 'src/fonts', f);
        if (fs.existsSync(src)) fs.copyFileSync(src, path.join(fontDir, f));
    }

    const outDir = path.join(root, 'docs/lookup');
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), renderPage(data));

    // مانيفست بسيط عشان "إضافة للشاشة الرئيسية" تفتح الصفحة لوحدها بشكل نضيف.
    fs.writeFileSync(
        path.join(root, 'docs/manifest.webmanifest'),
        JSON.stringify(
            {
                name: 'بحث بالكود — موبيليات المصطفى',
                short_name: 'بحث بالكود',
                lang: 'ar',
                dir: 'rtl',
                start_url: '/lookup/',
                scope: '/',
                display: 'standalone',
                background_color: '#0d0d0f',
                theme_color: '#0d0d0f',
                icons: [
                    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
                    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
                ],
            },
            null,
            1,
        ) + '\n',
    );
    // مانيفست المتجر نفسه: صفحة البحث بالكود ليها مانيفستها فوق (اسمها «بحث بالكود»
    // وبتفتح /lookup/)، فالمتجر بياخد مانيفست باسمه بيفتح الرئيسية.
    // الوصف والصور ده بيخلّوا شيت التثبيت على أندرويد يبان زي التطبيقات الحقيقية،
    // والاختصار بيفتح «بحث بالكود» على طول من ضغطة طويلة على الأيقونة.
    fs.writeFileSync(
        path.join(root, 'docs/manifest-store.webmanifest'),
        JSON.stringify(
            {
                id: '/',
                name: 'موبيليات المصطفى',
                short_name: 'المصطفى',
                description: 'موبيليات المصطفى - مطابخ، انتريهات، ركنات، غرف نوم، سفرة، وحدات تخزين ومكاتب. اسأل عن أي موديل على واتساب.',
                lang: 'ar',
                dir: 'rtl',
                start_url: '/',
                scope: '/',
                display: 'standalone',
                background_color: '#0d0d0f',
                theme_color: '#0d0d0f',
                prefer_related_applications: false,
                icons: [
                    { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
                    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
                ],
                screenshots: [
                    {
                        src: '/screenshots/home-1080x1920.jpg',
                        sizes: '1080x1920',
                        type: 'image/jpeg',
                        form_factor: 'narrow',
                        label: 'الرئيسية',
                    },
                    {
                        src: '/screenshots/product-1080x1920.jpg',
                        sizes: '1080x1920',
                        type: 'image/jpeg',
                        form_factor: 'narrow',
                        label: 'صفحة الموديل',
                    },
                ],
                shortcuts: [
                    {
                        name: 'بحث بالكود',
                        short_name: 'بحث بالكود',
                        url: '/lookup/',
                        icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
                    },
                ],
            },
            null,
            1,
        ) + '\n',
    );
    console.log('gen-lookup: docs/lookup/index.html —', data.items.length, 'موديل');
    return data.items.length;
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (invokedDirectly) genLookup(process.cwd());
