// محتوى HTML جاهز لكل صفحة، بيتحط جوّه <div id="root"> وقت النشر على Cloudflare.
//
// الفكرة: جوجل والزوار اللي من غير جافاسكريبت بيشوفوا العنوان والوصف والكود وصورة
// الموديل وزرار «اطلب الآن» وروابط الأقسام من غير ما يستنوا JS. أول ما الـJS يشتغل
// React بيرسم فوقهم، فالصفحة اللي بتشوفها هي هي بالظبط زي الأول.
//
// السكربت ده ما بيحتاجش أي مكتبة: بيقرا نفس ملفات البيانات اللي الموقع بيقراها
// (products.json / categories.json / home-sections.json / theme.json).
import fs from 'node:fs';
import path from 'node:path';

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

// نفس دوال src/data.ts المهمة للترتيب (منقولة حرفيًا عشان المحتوى الجاهز يطابق
// اللي بيتعرض فعلًا). أي تغيير هناك لازم يتعمل هنا كمان.
const hash32 = (s) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i += 1) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
};
const mulberry32 = (a) => () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const storeNoonCycleNumber = (now = new Date(), pinned = null) => {
    if (pinned !== null) return pinned;
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Africa/Cairo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(now);
    const pick = (type) => parts.find((p) => p.type === type)?.value ?? '';
    const day = Math.floor(Date.parse(`${pick('year')}-${pick('month')}-${pick('day')}T00:00:00Z`) / 86400000);
    return Number(pick('hour')) < 12 ? day - 1 : day;
};
const categoryOrderForDay = (list, day) => {
    const rand = mulberry32(hash32(`category-${day}`));
    const shuffled = [...list];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rand() * (i + 1));
        const tmp = shuffled[i];
        shuffled[i] = shuffled[j];
        shuffled[j] = tmp;
    }
    const videos = shuffled.filter((p) => p.videoItem);
    const rest = shuffled.filter((p) => !p.videoItem);
    if (!videos.length || !rest.length) return shuffled;
    const out = [];
    const step = rest.length / videos.length;
    let vi = 0;
    rest.forEach((p, i) => {
        if (vi < videos.length && i >= Math.round(vi * step)) {
            out.push(videos[vi]);
            vi += 1;
        }
        out.push(p);
    });
    while (vi < videos.length) {
        out.push(videos[vi]);
        vi += 1;
    }
    return out;
};

const readJson = (file) => {
    try {
        return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
        return null;
    }
};

export function loadStoreData(root, outDir = 'dist') {
    const file = readJson(path.join(root, 'docs/products.json'));
    const products = Array.isArray(file) ? file : file.products;
    const catsRaw = readJson(path.join(root, outDir, 'categories.json')) || readJson(path.join(root, 'docs/categories.json'));
    const cats = Array.isArray(catsRaw) ? catsRaw : catsRaw && catsRaw.categories;
    const sectionsRaw = readJson(path.join(root, outDir, 'home-sections.json'));
    const sections = Array.isArray(sectionsRaw) ? sectionsRaw : sectionsRaw && sectionsRaw.sections;
    const theme = readJson(path.join(root, outDir, 'theme.json')) || {};
    // رقم واتساب المتجر من src/data.ts (نفس المصدر اللي الموقع بيستخدمه)
    let whatsapp = '';
    let mapPlaceUrl = '';
    let facebook = '';
    let factoryAddress = '';
    let workshopAddress = '';
    let phoneDisplay = '';
    try {
        const src = fs.readFileSync(path.join(root, 'src/data.ts'), 'utf8');
        const pick = (re) => (src.match(re) || [])[1] || '';
        whatsapp = pick(/whatsapp:\s*'(\d+)'/);
        mapPlaceUrl = pick(/mapPlaceUrl:\s*'([^']+)'/);
        facebook = pick(/facebook:\s*'([^']+)'/);
        factoryAddress = pick(/factoryAddress:\s*'([^']+)'/);
        workshopAddress = pick(/workshopAddress:\s*'([^']+)'/);
        phoneDisplay = pick(/phoneDisplay:\s*'([^']+)'/);
    } catch {}
    const pinned = theme.dailyOrderMode === 'fixed' && Number(theme.pinnedCycle) > 0 ? Math.trunc(Number(theme.pinnedCycle)) : null;
    return {
        products,
        cats: (cats || []).filter((c) => c && c.id && c.name),
        sections: (sections || []).filter((s) => s && s.visible),
        whatsapp,
        mapPlaceUrl,
        facebook,
        factoryAddress,
        workshopAddress,
        phoneDisplay,
        whatsappLink: `https://wa.me/${whatsapp}?text=${encodeURIComponent('السلام عليكم، عايز أستفسر عن موديل')}`,
        day: storeNoonCycleNumber(new Date(), pinned),
        categoryOrderForDay,
    };
}

const cardHtml = (p) => {
    const { code, name } = splitName(p);
    return `<article class="store-card"><div class="store-card-media"><a href="/product/${esc(p.id)}/"><img src="${esc(p.image)}" alt="${esc(name)} — ${esc(code)}" loading="lazy" decoding="async" /></a></div><div class="store-card-body"><h3 class="store-card-name"><a href="/product/${esc(p.id)}/">${esc(name)}</a></h3>${p.short ? `<p class="store-card-short">${esc(p.short)}</p>` : ''}<a class="store-btn store-btn-gold" href="/product/${esc(p.id)}/">اختر الخيارات</a></div></article>`;
};

const catRowHtml = (cat) =>
    `<a class="store-catrow" href="/category/${esc(cat.id)}/"><img class="store-catrow-img" src="${esc(cat.image || '')}" alt="" /><span class="store-catrow-txt"><span class="store-catrow-name">${esc(cat.name)}</span></span><span class="store-catrow-go">دخول</span></a>`;

const catsBlock = (ctx) =>
    `<section class="store-sec"><h2 class="store-sec-title">الأقسام</h2><div class="store-catrows">${ctx.cats.map(catRowHtml).join('')}</div></section>`;

// روابط الموقع في آخر كل صفحة جاهزة: بتوصل جوجل لصفحات «عن الشركة» و«اتصل بنا»
// من كل موديل وكل قسم (React بيرسم الفوتر الحقيقي فوقهم بعد التحميل).
const siteNav = () =>
    `<nav class="store-crumb" aria-label="روابط الموقع"><a href="/">الرئيسية</a><span>‹</span><a href="/categories/">الفئات</a><span>‹</span><a href="/about/">عن الشركة</a><span>‹</span><a href="/contact/">تواصل معنا</a></nav>`;

const wrap = (inner) => `<div class="store"><div class="store-page"><main>${inner}${siteNav()}</main></div></div>`;

export function productBody(p, ctx) {
    const { code, name } = splitName(p);
    const cat = ctx.cats.find((c) => c.id === p.categoryId);
    const wa = `https://wa.me/${ctx.whatsapp}?text=${encodeURIComponent([
        'السلام عليكم، عايز أستفسر عن الموديل ده:',
        `1) ${name} — الكود: ${code} — الكمية: 1`,
        '',
        `لينك الموديل: ${ORIGIN}/product/${p.id}/`,
        '',
        'عدد الموديلات: 1 — إجمالي القطع: 1',
        'ممكن أعرف المتاح منه وكام السعر وتكلفة التوصيل؟',
    ].join('\n'))}`;
    const sameCat = ctx.products.filter((x) => x.id !== p.id && x.categoryId === p.categoryId);
    const others = [...sameCat, ...ctx.products.filter((x) => x.id !== p.id && x.categoryId !== p.categoryId)].slice(0, 6);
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
            `<a class="store-wa store-wa-wide" href="${esc(ctx.whatsappLink)}" target="_blank" rel="noopener noreferrer">اسأل على واتساب</a>` +
            `<a class="pdp-warranty" href="/warranty.pdf" target="_blank" rel="noopener noreferrer">الضمان — شهادة ضمان ١٠ سنين على كل قطعة</a></section>` +
            gallery +
            catsBlock(ctx) +
            `</div>`,
    );
}

export function categoryBody(cat, ctx) {
    const items = ctx.products.filter((p) => p.categoryId === cat.id);
    const ordered = items.length ? ctx.categoryOrderForDay(items, ctx.day) : [];
    const grid = ordered.length
        ? `<div class="store-grid">${ordered.map(cardHtml).join('')}</div>`
        : `<div class="store-empty"><h2 class="store-empty-title">موديلات ${esc(cat.name)} لسه بتتجمع</h2><p class="store-empty-text">أول ما الموديلات توصل هنعرضها هنا. لو محتاج مقاس أو تفصيلة، كلمنا على واتساب وهنرد عليك.</p></div>`;
    return wrap(
        `<nav class="store-crumb" aria-label="مسار"><a href="/">الرئيسية</a><span>‹</span><a href="/categories/">الفئات</a><span>‹</span><span>${esc(cat.name)}</span></nav>` +
            `<h1 class="store-title">${esc(cat.name)}</h1>` +
            `<p class="store-count">أكثر من 2000 تصميم</p>` +
            grid +
            catsBlock(ctx),
    );
}

// صفوف الرئيسية: اختيار ثابت في نفس اليوم، وكل صف بياخد موديلات مختلفة عن التاني.
function homeRows(ctx) {
    const day = ctx.day;
    const order = categoryOrderForDay(ctx.products, day);
    const used = new Set();
    const pick = (n) => {
        const out = [];
        for (const p of order) {
            if (out.length >= n) break;
            if (used.has(p.id)) continue;
            out.push(p);
            used.add(p.id);
        }
        return out;
    };
    const byType = new Map();
    for (const sec of ctx.sections) {
        const count = Math.max(1, Number(sec.count) || 3);
        byType.set(sec, pick(count));
    }
    return byType;
}

export function homeBody(ctx) {
    const rows = homeRows(ctx);
    const sectionsHtml = ctx.sections
        .filter((s) => (rows.get(s) || []).length > 0)
        .map(
            (s) =>
                `<section class="store-sec"><div class="store-sec-head"><div><h2 class="store-sec-title">${esc(s.title)}</h2></div></div><div class="store-grid">${rows
                    .get(s)
                    .map(cardHtml)
                    .join('')}</div></section>`,
        )
        .join('');
    return wrap(
        `<header class="store-top"><div class="store-brand-row"><a class="store-brand" href="/"><span class="store-brand-name">موبيليات المصطفى</span><img class="store-logo" src="/photos/logo.webp" alt="" aria-hidden="true" /></a></div></header>` +
            `<section class="store-hero"><img class="store-hero-img" src="/photos/hero-living-room.jpg" alt="" aria-hidden="true" /><div class="store-hero-veil"></div>` +
            `<div class="store-hero-top"><p class="store-hero-trust"><span>أكثر من ٢٥ عاماً من الخبرة · تأسست عام 2000</span></p><p class="store-hero-line">دقة التفاصيل تعكس مهارة أيدٍ محترفة، لنقدم جودة تُرى وتدوم.</p></div>` +
            `<div class="store-hero-copy"><h1 class="store-eyebrow">موبيليات المصطفى</h1><h2 class="store-hero-title">بيت هادئ يبدأ بقطعة واحدة</h2><p class="store-hero-sub">خشب وكتان وألوان ترابية، قطع نختارها لتعيش معك سنوات.</p><div class="store-hero-actions"><a href="/categories/" class="store-hero-link">تسوق حسب الغرفة ←</a></div></div></section>` +
            `<section class="store-sec"><a class="store-codeband" href="/lookup/"><span class="store-codeband-txt"><span class="store-codeband-head"><span class="store-codeband-title">بحث بالكود</span></span><span class="store-codeband-sub">عندك كود موديل؟ اكتبه وتظهر صورته وقسمه على طول</span></span></a></section>` +
            catsBlock(ctx) +
            sectionsHtml +
            // لينك HTML ثابت لأداة المقاسات (صفحة على جنب الموقع مش جوه الراوتر)،
            // عشان الزاحف يشوفه من غير جافاسكريبت. React بيرسم الفوتر الحقيقي فوقه.
            `<p class="store-foot-copy" style="padding:18px 16px 26px"><a class="store-foot-link" href="/size/">مقاسات الغرف</a></p>`,
    );
}

// كارت عنوان (المصنع / الورشة) — نفس شكل كارت العنوان في صفحة التواصل
const infoCard = (label, addr) =>
    `<div class="store-contact-card"><p class="store-contact-label">${esc(label)}</p><p class="store-contact-addr">${esc(addr)}</p></div>`;

const waHref = (ctx) => `https://wa.me/${ctx.whatsapp}`;

export function contactBody(ctx) {
    const tel = ctx.whatsapp;
    return wrap(
        `<nav class="store-crumb" aria-label="مسار"><a href="/">الرئيسية</a><span>‹</span><span>تواصل معنا</span></nav>` +
            `<h1 class="store-title">تواصل معنا</h1>` +
            `<p class="store-lead">كلم صاحب المصنع على طول على واتساب، أو تعالى لنا في المصنع أو الورشة.</p>` +
            infoCard('المصنع', ctx.factoryAddress) +
            infoCard('الورشة', ctx.workshopAddress) +
            `<div class="store-contact-card"><p class="store-contact-label">تليفون وواتساب</p><p class="store-contact-addr"><a class="store-phone" href="tel:+${esc(tel)}" dir="ltr">${esc(ctx.phoneDisplay)}</a></p></div>` +
            `<a class="store-wa store-wa-wide" href="${esc(waHref(ctx))}" target="_blank" rel="noopener noreferrer">واتساب: <bdi dir="ltr">${esc(ctx.phoneDisplay)}</bdi></a>` +
            `<a class="store-btn store-btn-gold store-wide-btn store-map-btn" href="${esc(ctx.mapPlaceUrl)}" target="_blank" rel="noopener noreferrer">موقع الورشة على الخريطة</a>` +
            `<a class="store-fb-line" href="${esc(ctx.facebook)}" target="_blank" rel="noreferrer">صفحتنا على فيسبوك</a>`,
    );
}

export function aboutBody(ctx) {
    return wrap(
        `<nav class="store-crumb" aria-label="مسار"><a href="/">الصفحة الرئيسية</a><span>‹</span><span>نبذة عنا</span></nav>` +
            `<h1 class="store-title">موبيليات المصطفى</h1>` +
            `<div class="store-about">` +
            `<p class="store-about-text">موبيليات المصطفى ورشة ومصنع أثاث مصري، بدأ شغلنا سنة 2000، وأكثر من ٢٥ سنة بنصنّع أثاث البيت: مطابخ، انتريهات، ركنات، صالونات، غرف نوم، سفرة، وحدات تخزين ومكاتب.</p>` +
            `<p class="store-about-text">بنشتغل على الخشب بتفاصيل دقيقة وتشطيب نضيف، وبننفّذ حسب الطلب: المقاس واللون والتفصيلة اللي تناسب أوضتك، من غير ما تشتري حاجة جاهزة مش على مقاسك.</p>` +
            `<p class="store-about-text">دقة التفاصيل تعكس مهارة أيدٍ محترفة، لنقدم جودة تُرى وتدوم.</p>` +
            `</div>` +
            infoCard('المصنع', ctx.factoryAddress) +
            infoCard('الورشة', ctx.workshopAddress) +
            `<a class="store-wa store-wa-wide" href="${esc(waHref(ctx))}" target="_blank" rel="noopener noreferrer">كلمنا على واتساب</a>` +
            `<p class="store-lead">كل التفاصيل والمقاسات بنتفق عليها في الواتساب.</p>`,
    );
}

export function categoriesBody(ctx) {
    return wrap(
        `<nav class="store-crumb" aria-label="مسار"><a href="/">الرئيسية</a><span>‹</span><span>الفئات</span></nav>` +
            `<h1 class="store-title">تصفّح الأقسام</h1>` +
            catsBlock(ctx),
    );
}

// محتوى الصفحات الثابتة التلاتة (عن الشركة / اتصل بنا / الأقسام)
export function buildInfoBodies(root, outDir = 'dist') {
    const ctx = loadStoreData(root, outDir);
    return { about: aboutBody(ctx), contact: contactBody(ctx), categories: categoriesBody(ctx) };
}

// بيحط المحتوى جوّه #root بدل شاشة التحميل
export function injectBody(html, body) {
    const start = html.indexOf('<div id="root">');
    if (start === -1) return html;
    const end = html.lastIndexOf('</div>', html.indexOf('</body>'));
    if (end === -1) return html;
    return html.slice(0, start) + `<div id="root">${body}</div>` + html.slice(end + 6);
}

// بيجهّز محتوى كل الصفحات مرة واحدة
export function buildBodies(root, outDir = 'dist') {
    const ctx = loadStoreData(root, outDir);
    const products = new Map();
    for (const p of ctx.products) products.set(p.id, productBody(p, ctx));
    const categories = new Map();
    for (const cat of ctx.cats) categories.set(cat.id, categoryBody(cat, ctx));
    return { home: homeBody(ctx), products, categories };
}

export { ORIGIN };
