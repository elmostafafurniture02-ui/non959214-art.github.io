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

// صفحات «تجارب المتجر» و«قبل وبعد»: نفس الصفحة بعنوان ووصف مخصصين لمشاركة الواتساب والفيسبوك.
const ORIGIN = 'https://elmostafa-furniture.pages.dev';
const expPage = (url, title, desc, image) => idx
    .toString('utf8')
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${desc}" />`)
    .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${title}" />`)
    .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${desc}" />`)
    .replace(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${ORIGIN}${url}" />`)
    .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${ORIGIN}${url}" />`)
    .replace('</head>', `<meta property="og:image" content="${ORIGIN}${image}" />\n</head>`);
const expPages = [
    ['experiences', '/experiences', 'تجارب المتجر | موبيليات المصطفى',
        'جرّب المتجر قبل ما تشتري: ابحث عن اللوجو، اكتشف غرفة أحلامك، صمم ذوقك، جولة داخل المعرض، واختار ونَسّق.',
        '/photos/diff/cover.jpg'],
    ['experiences/differences', '/experiences/differences', 'ابحث عن اللوجو | موبيليات المصطفى',
        'في كل صورة خمس لوجوهات مخبية من لوجو المتجر. دوس على اللوجو لما تلاقيه، ولما تلاقي الخمسة تنتقل للمرحلة اللي بعدها.',
        '/photos/diff/cover.jpg'],
    ['experiences/differences5', '/experiences/differences5', 'الاختلافات الخمسة | موبيليات المصطفى',
        'صورتين لنفس الغرفة: في واحدة خمس حاجات مخبية (مفاتيح، وردة، موبايل، نظارة شمسية، حقيبة) والتانية مفيهاش. لاقي الخمسة كلهم.',
        '/photos/diff/cover.jpg'],
    ['experiences/guessroom', '/experiences/guessroom', 'خمّن الغرفة دي | موبيليات المصطفى',
        'صورة غرفة مغششة وتلات اختيارات: اختار نوع الغرفة الصح، وشوف الصورة الأصلية ولو صح يطلع احتفال.',
        '/photos/hero-living-room.jpg'],
    ['experiences/factory', '/experiences/factory', 'جولة في المصنع | موبيليات المصطفى',
        'جولة في مصنع موبيليات المصطفى: ٨ محطات من مخزن الأخشاب لحد معرض المنتجات النهائية، قبل/بعد، واختبر معلوماتك.',
        '/photos/hero-living-room.jpg'],
    ['experiences/room3d', '/experiences/room3d', 'صمّم غرفتك 3D | موبيليات المصطفى',
        'لعبة تصميم غرفة ثلاثية الأبعاد: اسحب الكنبة والترابيزة والسجادة والأباجورة في الغرفة، وخد نقاط على التنسيق، وعدّي المستويات.',
        '/photos/hero-living-room.jpg'],
    ['experiences/tour', '/experiences/tour', 'جولة داخل المعرض | موبيليات المصطفى',
        'امشي في المعرض قسم قسم، دوس «عجبتني» على اللي يعجبك، وابعت لستة اللي عجبك بالكود على واتساب المتجر.',
        '/photos/hero-living-room.jpg'],
    ['experiences/taste', '/experiences/taste', 'صمم ذوقك | موبيليات المصطفى',
        'اختار نوع الغرفة ولون الحيطة ولون الأثاث، وشوف تصميمات مقترحة من المتجر على ذوقك.',
        '/photos/hero-living-room.jpg'],
    ['experiences/profile', '/experiences/profile', 'بروفايل بيتك | موبيليات المصطفى',
        'أربع أسئلة صغيرة عن بيتك: مين عايش فيه، ومقاس الأوضة، والألوان اللي بتحبها، وميزانيتك. وبعدها بروفايل بالقطع والخامات اللي تناسبك وموديلات من المتجر.',
        '/photos/hero-living-room.jpg'],
    ['experiences/maze', '/experiences/maze', 'لعبة المتاهة | موبيليات المصطفى',
        'خمس مراحل متاهة، كل مرحلة تلات مداخل وطريق واحد بس بيوصل للقطعة. اختار المدخل الصح واوصل لقطعة من قسم مختلف.',
        '/photos/corner/mos-1966.jpg'],
];
for (const [dir, url, title, desc, image] of expPages) {
    fs.mkdirSync(`docs/${dir}`, { recursive: true });
    fs.writeFileSync(`docs/${dir}/index.html`, expPage(url, title, desc, image));
}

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
