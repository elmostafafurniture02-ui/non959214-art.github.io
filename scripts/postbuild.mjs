// بعد البناء: صفحات بديلة للاستضافة الساكنة + ملف .nojekyll.
import fs from 'node:fs';
import { genStatic } from './gen-static.mjs';
const idx = fs.readFileSync('docs/index.html');
// صفحة اللعبة: نفس الصفحة بس بعنوان ووصف مخصصين لمشاركة الواتساب والفيسبوك.
const gameTitle = 'العب معانا: ذوقك إيه؟ | لعبة بيت موبيليات المصطفى';
const gameDesc = 'اكتب اسمك، واختار ركنه وغرفه نوم وسفره ومطبخ من شغلنا، والكاميرا تدخل بيتك والبالونات تفرقع. العب وابعت اللعبه لصحابك.';
const gameHtml = idx
    .toString('utf8')
    .replace(/<title>[^<]*<\/title>/, `<title>${gameTitle}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${gameDesc}" />`)
    .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${gameTitle}" />`)
    .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${gameDesc}" />`)
    .replace('</head>', '<meta property="og:image" content="https://elmostafa-furniture.pages.dev/photos/hero-living-room.jpg" />\n<meta property="og:url" content="https://elmostafa-furniture.pages.dev/game" />\n<link rel="canonical" href="https://elmostafa-furniture.pages.dev/game" />\n</head>');
fs.mkdirSync('docs/game', { recursive: true });
fs.writeFileSync('docs/game/index.html', gameHtml);
// /quiz بقى نفس اللعبة، فالصفحة القديمة بتاعته بتتشال وبتتحول لنفس صفحة اللعبة.
fs.mkdirSync('docs/quiz', { recursive: true });
fs.writeFileSync('docs/quiz/index.html', gameHtml);

fs.writeFileSync('docs/200.html', idx);   // Surge: fallback للروابط العميقة
fs.copyFileSync('scripts/404.html', 'docs/404.html');   // صفحة 404 حقيقية بترجع status 404
// صفحات بتتبني بالجافاسكريبت بس (ملهاش ملف ثابت): بنحط ليها نسخة من index.html
// عشان تفضل تفتح 200 بعد ما 404.html قفل fallback الـ SPA.
// صفحات الأقسام و«عن الشركة» و«اتصل بنا» بقت بتتولّد في gen-static بعنوانها وكانونيكالها.
for (const r of ['cart', 'search', 'wishlist']) {
    fs.mkdirSync(`docs/${r}`, { recursive: true });
    fs.writeFileSync(`docs/${r}/index.html`, idx);
}
fs.writeFileSync('docs/.nojekyll', '');
genStatic(process.cwd(), { pages: false, outDir: 'docs' });
console.log('postbuild: 200.html, 404.html, .nojekyll');
