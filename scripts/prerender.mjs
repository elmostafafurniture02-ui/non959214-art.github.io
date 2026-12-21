// محتوى HTML جاهز لكل صفحة، بيتحط جوّه <div id="root"> وقت النشر على Cloudflare.
//
// الفكرة: جوجل والزوار اللي من غير جافاسكريبت بيشوفوا العنوان والوصف والكود وصورة
// الموديل وزرار «اطلب الآن» وروابط الأقسام من غير ما يستنوا JS. أول ما الـJS يشتغل
// React بيرسم فوقهم، فالصفحة اللي بتشوفها هي هي بالظبط زي الأول.
//
// نفس دوال src/data.ts هي اللي بتختار منتجات الرئيسية، فالمحتوى الجاهز مطابق
// لللي بيتعرض فعلًا (مفيش نسخة تانية من المنطق).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ORIGIN = 'https://elmostafa-furniture.pages.dev';
const esc = (s) =>
    String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

// كود الموديل واسمه: نفس الطريقة اللي في صفحة المنتج (الكود بيتشال من الاسم)
function splitName(p) {
    const m = String(p.name || '').match(/MOS\s*\d+[A-Z]?/i);
    const code = (m ? m[0] : p.id).replace(/\s+/g, '').toUpperCase();
    const name =
        String(p.name || '')
            .replace(m ? m[0] : '\u0000', '')
            .replace(/\s{2,}/g, ' ')
            .replace(/\s*—\s*$/, '')
            .replace(/^—\s*/, '')
            .trim() || String(p.name || '');
    return { code, name };
}

async function bundleData(root) {
    const esbuild = await import('esbuild');
    const outfile = path.join(root, 'node_modules', '.cache', 'store-data.mjs');
    fs.mkdirSync(path.dirname(outfile), { recursive: true });
    await esbuild.build({
        entryPoints: [path.join(root, 'src/data.ts')],
        bundle: true,
        format: 'esm',
        platform: 'neutral',
        outfile,
        logLevel: 'silent',
    });
    return outfile;
}

// بنجهّز نفس الحاجات اللي main.tsx بيجهّزها قبل ما يحمّل التطبيق
export async function loadStoreData(root, outDir = 'dist') {
    const read = (name) => {
        try {
            return JSON.parse(fs.readFileSync(path.join(root, outDir, name), 'utf8'));
        } catch {
            return null;
        }
    };
    const productsFile = JSON.parse(fs.readFileSync(path.join(root, 'docs/products.json'), 'utf8'));
    const products = Array.isArray(productsFile) ? productsFile : productsFile.products;
    const catsFile = read('categories.json');
    const cats = Array.isArray(catsFile) ? catsFile : catsFile && catsFile.categories;
    const sectionsFile = read('home-sections.json');
    const sections = Array.isArray(sectionsFile) ? sectionsFile : sectionsFile && sectionsFile.sections;
    const theme = read('theme.json') || {};

    const data = { products };
    if (Array.isArray(cats) && cats.length) data.categories = cats;
    if (Array.isArray(sections) && sections.length) data.homeSections = sections;
    globalThis.__STORE_DATA__ = data;

    const mod = await import(`${new URL('file://' + (await bundleData(root))).href}?v=${Date.now()}`);
    if (theme && theme.dailyOrderMode === 'fixed') mod.setPinnedCycle(Number(theme.pinnedCycle));
    return { mod, products: mod.products, theme };
}

const cardHtml = (p) => {
    const { code, name } = splitName(p);
    return `<article class="store-card"><div class="store-card-media"><a href="/product/${esc(p.id)}/"><img src="${esc(p.image)}" alt="${esc(name)} — ${esc(code)}" loading="lazy" decoding="async" /></a></div><div class="store-card-body"><h3 class="store-card-name"><a href="/product/${esc(p.id)}/">${esc(name)}</a></h3>${p.short ? `<p class="store-card-short">${esc(p.short)}</p>` : ''}<a class="store-btn store-btn-gold" href="/product/${esc(p.id)}/">اختر الخيارات</a></div></article>`;
};

const catRowHtml = (cat) =>
    `<a class="store-catrow" href="/category/${esc(cat.id)}/"><img class="store-catrow-img" src="${esc(cat.image || '')}" alt="" /><span class="store-catrow-txt"><span class="store-catrow-name">${esc(cat.name)}</span></span><span class="store-catrow-go">دخول</span></a>`;

const wrap = (inner) => `<div class="store"><div class="store-page"><main>${inner}</main></div></div>`;

export function productBody(p, { mod, cats }) {
    const { code, name } = splitName(p);
    const cat = cats.find((c) => c.id === p.categoryId);
    const wa = `https://wa.me/${mod.store.whatsapp}?text=${encodeURIComponent([
        'السلام عليكم، عايز أستفسر عن الموديل ده:',
        `1) ${name} — الكود: ${code} — الكمية: 1`,
        '',
        `لينك الموديل: ${ORIGIN}/product/${p.id}/`,
        '',
        'عدد الموديلات: 1 — إجمالي القطع: 1',
        'ممكن أعرف المتاح منه وكام السعر وتكلفة التوصيل؟',
    ].join('\n'))}`;
    const sameCat = mod.products.filter((x) => x.id !== p.id && x.categoryId === p.categoryId);
    const others = [...sameCat, ...mod.products.filter((x) => x.id !== p.id && x.categoryId !== p.categoryId)].slice(0, 6);
    const gallery = others.length
        ? `<section class="store-gallery-sec"><h2 class="store-gallery-title">${p.categoryId === '720' ? 'موديلات مطبخ تانية' : 'موديلات تانية'}</h2><div class="store-gallery">${others
              .map(
                  (o) =>
                      `<a class="store-gallery-item" href="/product/${esc(o.id)}/"><img src="${esc(o.image)}" alt="${esc(o.name)}" loading="lazy" decoding="async" /><span class="store-gallery-cap">${esc(o.name)}</span></a>`,
              )
              .join('')}</div></section>`
        : '';
    return wrap(
        `<div class="pdp">` +
            `<div class="pdp-hero"><div class="pdp-circle${p.fit === 'contain' ? ' pdp-circle-fit' : ''}"><img src="${esc(p.image)}" alt="${esc(name)} — ${esc(code)}" /></div></div>` +
            `<h1 class="pdp-title">${esc(name)}</h1>` +
            `<p class="pdp-short">${esc(p.pdpShort || p.short)}</p>` +
            `<div class="pdp-code-row"><span class="pdp-code" dir="ltr">${esc(code)}</span></div>` +
            `<section class="pdp-about"><h2 class="pdp-h2">عن المنتج</h2><p>${esc(p.long || p.short)}</p></section>` +
            (p.categoryId !== '720' ? `<p class="pdp-color-note">يتم التنفيذ اللون حسب ذوق العميل</p>` : '') +
            (cat ? `<p class="pdp-short">القسم: <a href="/category/${esc(cat.id)}/">${esc(cat.name)}</a></p>` : '') +
            `<section class="pdp-order" id="order"><p class="pdp-order-tag">اطلب الموديل</p><h2 class="pdp-order-name">${esc(name)}</h2>` +
            `<a class="pdp-buy" href="${esc(wa)}" target="_blank" rel="noopener noreferrer">اطلب الآن</a>` +
            `<a class="store-wa store-wa-wide" href="${esc(mod.store.whatsappLink)}" target="_blank" rel="noopener noreferrer">اسأل على واتساب</a></section>` +
            gallery +
            `<section class="store-sec"><h2 class="store-sec-title">الأقسام</h2><div class="store-catrows">${cats.map(catRowHtml).join('')}</div></section>` +
            `</div>`,
    );
}

export function categoryBody(cat, { mod, cats }) {
    const items = mod.products.filter((p) => p.categoryId === cat.id);
    const ordered = items.length ? mod.categoryOrderForDay(items, mod.storeNoonCycleNumber()) : [];
    const grid = ordered.length
        ? `<div class="store-grid">${ordered.map(cardHtml).join('')}</div>`
        : `<div class="store-empty"><h2 class="store-empty-title">موديلات ${esc(cat.name)} لسه بتتجمع</h2><p class="store-empty-text">أول ما الموديلات توصل هنعرضها هنا. لو محتاج مقاس أو تفصيلة، كلمنا على واتساب وهنرد عليك.</p></div>`;
    return wrap(
        `<nav class="store-crumb" aria-label="مسار"><a href="/">الرئيسية</a><span>‹</span><a href="/categories/">الفئات</a><span>‹</span><span>${esc(cat.name)}</span></nav>` +
            `<h1 class="store-title">${esc(cat.name)}</h1>` +
            `<p class="store-count">أكثر من 2000 تصميم</p>` +
            grid +
            `<section class="store-sec"><h2 class="store-sec-title">كل الأقسام</h2><div class="store-catrows">${cats.map(catRowHtml).join('')}</div></section>`,
    );
}

export function homeBody({ mod, cats }) {
    const day = mod.storeNoonCycleNumber();
    const rows = mod.homeRowsForDay(day, mod.bestSellerPool, mod.firstOfCategoryForDay(day));
    const sections = (mod.homeSections || [])
        .filter((s) => s.visible)
        .map((s) => {
            const pool = s.type === 'offer' ? rows.offer : s.type === 'best' ? rows.best : s.type === 'new' ? [...mod.products].reverse() : rows.featured;
            return { ...s, items: mod.homeRowForSection(s, day, pool) };
        })
        .filter((s) => s.items.length > 0);
    const sectionsHtml = sections
        .map(
            (s) =>
                `<section class="store-sec"><div class="store-sec-head"><div><h2 class="store-sec-title">${esc(s.title)}</h2></div></div><div class="store-grid">${s.items
                    .map(cardHtml)
                    .join('')}</div></section>`,
        )
        .join('');
    return wrap(
        `<section class="store-hero"><img class="store-hero-img" src="/photos/hero-living-room.jpg" alt="" aria-hidden="true" /><div class="store-hero-veil"></div>` +
            `<div class="store-hero-top"><p class="store-hero-trust"><span>أكثر من ٢٥ عاماً من الخبرة · تأسست عام 2000</span></p><p class="store-hero-line">دقة التفاصيل تعكس مهارة أيدٍ محترفة، لنقدم جودة تُرى وتدوم.</p></div>` +
            `<div class="store-hero-copy"><p class="store-eyebrow">أثاث وديكور</p><h1 class="store-hero-title">بيت هادئ يبدأ بقطعة واحدة</h1><p class="store-hero-sub">خشب وكتان وألوان ترابية، قطع نختارها لتعيش معك سنوات.</p><div class="store-hero-actions"><a href="/categories/" class="store-hero-link">تسوق حسب الغرفة ←</a></div></div></section>` +
            `<section class="store-sec"><a class="store-codeband" href="/lookup/"><span class="store-codeband-txt"><span class="store-codeband-head"><span class="store-codeband-title">بحث بالكود</span></span><span class="store-codeband-sub">عندك كود موديل؟ اكتبه وتظهر صورته وقسمه على طول</span></span></a></section>` +
            `<section class="store-sec"><div class="store-sec-head"><div><p class="store-eyebrow">تصنيفات مختارة</p><p class="store-sec-sub">اختر من بين مجموعة متنوعة من الفئات</p></div></div><div class="store-catrows">${cats
                .map(catRowHtml)
                .join('')}</div></section>` +
            sectionsHtml,
    );
}

// بيحط المحتوى جوّه #root بدل شاشة التحميل
export function injectBody(html, body) {
    const start = html.indexOf('<div id="root">');
    if (start === -1) return html;
    const end = html.lastIndexOf('</div>', html.indexOf('</body>'));
    if (end === -1) return html;
    return html.slice(0, start) + `<div id="root">${body}</div>` + html.slice(end + 6);
}

export { ORIGIN };

// بيجهّز محتوى كل الصفحات مرة واحدة
export async function buildBodies(root, outDir = 'dist') {
    const ctx = await loadStoreData(root, outDir);
    const cats = (ctx.mod.orderedCategories && ctx.mod.orderedCategories.length ? ctx.mod.orderedCategories : ctx.mod.categories) || [];
    const full = { mod: ctx.mod, cats };
    const products = new Map();
    for (const p of ctx.mod.products) products.set(p.id, productBody(p, full));
    const categories = new Map();
    for (const cat of cats) categories.set(cat.id, categoryBody(cat, full));
    return { home: homeBody(full), products, categories };
}
