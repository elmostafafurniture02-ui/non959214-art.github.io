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
import { injectBody } from './prerender.mjs';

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

function pageHtml(shell, { title, description, image, url, noindex }) {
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
        ...cats.map((id) => `${ORIGIN}/category/${id}/`),
        ...products.map((p) => `${ORIGIN}/product/${p.id}/`),
    ];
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

    if (!pages) {
        console.log('gen-static:', outDir, '— robots.txt + sitemap.xml،', urls.length, 'رابط');
        return urls.length;
    }

    const shell = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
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
        });
        const dir = path.join(out, 'category', id);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), bodies && bodies.categories.has(id) ? injectBody(html, bodies.categories.get(id)) : html);
        made += 1;
    }

    console.log('gen-static:', outDir, '— robots.txt + sitemap.xml +', made, 'صفحة معاينة');
    return made;
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (invokedDirectly) genStatic(process.cwd(), { outDir: process.argv[2] || 'dist' });
