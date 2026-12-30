// ملفات ثابتة بتتولّد مع كل بناء من نفس بيانات المتجر (docs/products.json):
//
// 1) robots.txt و sitemap.xml حقيقيين — قبل كده كان السيرفر بيرجّع صفحة الموقع
//    نفسها للاتنين، لأنهم ما كانوش موجودين.
// 2) نسخة من index.html لكل موديل وكل قسم، فيها العنوان والوصف وصورة الموديل
//    و og:image والكانونيكال. واتساب وفيسبوك ما بيشغّلوش جافاسكريبت، فالمعاينة
//    كانت بتبان واحدة لكل اللينكات؛ بالملفات دي كل لينك بيبان بشكله.
//
// السكربت مابيلمسش docs/products.json ولا أي بيانات، وبيكتب ملفات بس.
import fs from 'node:fs';
import path from 'node:path';
import { injectBody, buildInfoBodies } from './prerender.mjs';

const ORIGIN = 'https://elmostafa-furniture.pages.dev';
const SITE_NAME = 'موبيليات المصطفى';
const DEFAULT_OG = `${ORIGIN}/photos/og-logo.png`;

const escAttr = (s) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// أسماء الأقسام من src/data.ts — نفس المصدر اللي الموقع بيقرا منه.
function readCategories(root) {
    const src = fs.readFileSync(path.join(root, 'src/data.ts'), 'utf8');
    const out = new Map();
    for (const m of src.matchAll(/\{\s*id:\s*'(\d+)',\s*name:\s*'([^']+)'/g)) {
        if (!out.has(m[1])) out.set(m[1], m[2]);
    }
    return out;
}

// بيبدّل تاج واحد في الهيد، وبيقف بخطأ لو التاج مش موجود — عشان لو حد شال
// تاج من index.html ما ننشرش صفحات معاينتها ناقصة من غير ما ناخد بالنا.
function replaceTag(html, re, replacement, label) {
    if (!re.test(html)) throw new Error(`gen-static: ${label} مش موجود في index.html`);
    return html.replace(re, replacement);
}

// بيانات منظّمة: Product لكل موديل (من غير أي سعر) و BreadcrumbList للمسار.
const productLd = (p, catName, url) => {
    const m = String(p.name || '').match(/MOS\s*\d+[A-Z]?/i);
    const code = (m ? m[0] : p.id).replace(/\s+/g, '').toUpperCase();
    const out = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: String(p.name || '').trim(),
        image: [ORIGIN + p.image],
        sku: code,
        mpn: code,
        description: String(p.pdpShort || p.short || '').trim(),
        brand: { '@type': 'Brand', name: SITE_NAME },
        url,
    };
    if (catName) out.category = catName;
    return out;
};

const crumbsLd = (items) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: it.url })),
});

function pageHtml(shell, { title, description, image, url, noindex, jsonld }) {
    let html = shell;
    html = replaceTag(html, /<title>[^<]*<\/title>/, `<title>${escAttr(title)}</title>`, 'title');
    html = replaceTag(html, /<meta name="description"[^>]*>/, `<meta name="description" content="${escAttr(description)}" />`, 'description');
    html = replaceTag(html, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${escAttr(title)}" />`, 'og:title');
    html = replaceTag(html, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${escAttr(description)}" />`, 'og:description');
    html = replaceTag(html, /<meta property="og:image"[^>]*>/, `<meta property="og:image" content="${escAttr(image)}" />`, 'og:image');
    html = replaceTag(html, /<meta property="og:image:alt"[^>]*>/, `<meta property="og:image:alt" content="${escAttr(title)}" />`, 'og:image:alt');
    html = replaceTag(html, /<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${escAttr(url)}" />`, 'og:url');
    html = replaceTag(html, /<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${escAttr(url)}" />`, 'canonical');
    html = replaceTag(html, /<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${escAttr(title)}" />`, 'twitter:title');
    html = replaceTag(html, /<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${escAttr(description)}" />`, 'twitter:description');
    html = replaceTag(html, /<meta name="twitter:image"[^>]*>/, `<meta name="twitter:image" content="${escAttr(image)}" />`, 'twitter:image');
    // مقاسات صورة الرئيسية (١٢٠٠×٦٣٠) مش صح لصور الموديلات والأقسام، فبنشيلها
    // من الصفحات دي عشان واتساب ما يقراش مقاس غلط.
    if (image !== DEFAULT_OG) {
        html = html.replace(/<meta property="og:image:(type|width|height)"[^>]*>\s*/g, '');
    }
    if (jsonld && jsonld.length) {
        const blocks = jsonld
            .map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`)
            .join('\n');
        html = html.replace('</head>', `${blocks}\n</head>`);
    }
    if (noindex) html = html.replace('</head>', '<meta name="robots" content="noindex,follow" />\n</head>');
    return html;
}

export function genStatic(root, { pages = true, outDir = 'docs', bodies = null } = {}) {
    const out = path.resolve(root, outDir);
    const products = JSON.parse(fs.readFileSync(path.join(root, 'docs/products.json'), 'utf8')).products;
    const catNames = readCategories(root);

    // صورة القسم: أول موديل فيه، عشان المعاينة تفضل صورة من شغل المتجر نفسه.
    const catCover = new Map();
    for (const p of products) if (!catCover.has(p.categoryId)) catCover.set(p.categoryId, p.image);

    const cats = [...new Set(products.map((p) => p.categoryId))].filter((id) => catNames.has(id));

    const urls = [
        `${ORIGIN}/`,
        `${ORIGIN}/categories/`,
        `${ORIGIN}/about/`,
        `${ORIGIN}/contact/`,
        // صفحات ثابتة على جنب الموقع (مش جوه تطبيق React): أداة المقاسات والبحث بالكود
        `${ORIGIN}/size/`,
        `${ORIGIN}/lookup/`,
        // تجارب المتجر (صفحات React ليها ملفات ثابتة في postbuild)
        `${ORIGIN}/experiences/`,
        `${ORIGIN}/experiences/differences/`,
        `${ORIGIN}/experiences/tour/`,
        `${ORIGIN}/experiences/taste/`,
        ...cats.map((id) => `${ORIGIN}/category/${id}/`),
        ...products.map((p) => `${ORIGIN}/product/${p.id}/`),
    ];
    // «بروفايل بيتك» بيدخل الـsitemap بس لو مفتوح من «المظهر»
    let profileShown = false;
    try {
        profileShown = JSON.parse(fs.readFileSync(path.join(root, 'docs/theme.json'), 'utf8')).profile === 'show';
    } catch { profileShown = false; }
    if (profileShown) urls.splice(urls.indexOf(`${ORIGIN}/experiences/taste/`) + 1, 0, `${ORIGIN}/experiences/profile/`);

    const sitemap = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...urls.map((u) => `<url><loc>${u}</loc></url>`),
        '</urlset>',
        '',
    ].join('\n');
    fs.writeFileSync(path.join(out, 'sitemap.xml'), sitemap);

    fs.writeFileSync(
        path.join(out, 'robots.txt'),
        ['User-agent: *', 'Allow: /', 'Disallow: /cart', 'Disallow: /wishlist', '', `Sitemap: ${ORIGIN}/sitemap.xml`, ''].join('\n'),
    );

    const shell = fs.readFileSync(path.join(out, 'index.html'), 'utf8');

    // صفحات ثابتة: عن الشركة / اتصل بنا / الأقسام — عنوان ووصف وكانونيكال ومحتوى حقيقي
    // (مش نسخة من الرئيسية)، عشان جوجل تشوف كلام الشركة والعنوان والتليفون.
    const info = bodies && bodies.about ? bodies : buildInfoBodies(root, outDir);
    const infoPages = [
        {
            dir: 'about',
            url: `${ORIGIN}/about/`,
            title: `عن الشركة | ${SITE_NAME}`,
            description: 'موبيليات المصطفى: ورشة ومصنع أثاث من سنة 2000. مطابخ، انتريهات، ركنات، غرف نوم، سفرة، وحدات تخزين ومكاتب، وتنفيذ حسب الطلب. المصنع في المنيا الجديدة والورشة في أبو قرقاص.',
            body: info.about,
        },
        {
            dir: 'contact',
            url: `${ORIGIN}/contact/`,
            title: `اتصل بنا | ${SITE_NAME}`,
            description: 'عنوان المصنع في المنطقة الصناعية بالمنيا الجديدة، وعنوان الورشة في المطاهرة القبلية بأبو قرقاص، والتليفون والواتساب وموقع الورشة على الخريطة.',
            body: info.contact,
        },
        {
            dir: 'categories',
            url: `${ORIGIN}/categories/`,
            title: `تصفّح الأقسام | ${SITE_NAME}`,
            description: 'كل أقسام موبيليات المصطفى: مطابخ، انتريهات، ركنات، صالونات، غرف نوم، سفرة، وحدات تخزين، مكاتب وديكورات خشبية.',
            body: info.categories,
        },
    ];
    for (const pg of infoPages) {
        const html = injectBody(
            pageHtml(shell, { title: pg.title, description: pg.description, image: DEFAULT_OG, url: pg.url }),
            pg.body,
        );
        const dir = path.join(out, pg.dir);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), html);
    }

    if (!pages) {
        console.log('gen-static:', outDir, '— robots.txt + sitemap.xml +', infoPages.length, 'صفحة ثابتة');
        return urls.length;
    }

    let made = 0;

    for (const p of products) {
        const url = `${ORIGIN}/product/${p.id}/`;
        const html = pageHtml(shell, {
            title: `${p.name} | ${SITE_NAME}`,
            // وصف المعاينة في واتساب: الوصف القصير، وبعده نقطة، وبعده سطر الطلب —
            // من غير النقطة كان الوصف والسطر بيلزقوا في بعض
            description: `${(p.pdpShort || p.short).trim().replace(/[.،]\s*$/, '')}. اطلب الموديل أو استفسر عنه على واتساب.`,
            image: ORIGIN + p.image,
            url,
            jsonld: [
                productLd(p, catNames.get(p.categoryId), url),
                crumbsLd([
                    { name: 'الرئيسية', url: `${ORIGIN}/` },
                    ...(catNames.get(p.categoryId) ? [{ name: catNames.get(p.categoryId), url: `${ORIGIN}/category/${p.categoryId}/` }] : []),
                    { name: p.name, url },
                ]),
            ],
        });
        const dir = path.join(out, 'product', p.id);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), bodies && bodies.products.has(p.id) ? injectBody(html, bodies.products.get(p.id)) : html);
        made += 1;
    }

    for (const id of cats) {
        const name = catNames.get(id);
        const n = products.filter((p) => p.categoryId === id).length;
        const url = `${ORIGIN}/category/${id}/`;
        const html = pageHtml(shell, {
            title: `${name} | ${SITE_NAME}`,
            description: `${n} موديل ${name} في ${SITE_NAME}. اتفرج على الصور، واطلب أو استفسر عن أي موديل على واتساب.`,
            image: ORIGIN + (catCover.get(id) || '/photos/hero-living-room.jpg'),
            url,
            jsonld: [
                crumbsLd([
                    { name: 'الرئيسية', url: `${ORIGIN}/` },
                    { name: 'الفئات', url: `${ORIGIN}/categories/` },
                    { name: name, url },
                ]),
            ],
        });
        const dir = path.join(out, 'category', id);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), bodies && bodies.categories.has(id) ? injectBody(html, bodies.categories.get(id)) : html);
        made += 1;
    }


    console.log('gen-static:', outDir, '— robots.txt + sitemap.xml +', made, 'صفحة معاينة +', infoPages.length, 'صفحة ثابتة');
    return made;
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (invokedDirectly) genStatic(process.cwd(), { outDir: process.argv[2] || 'dist' });
