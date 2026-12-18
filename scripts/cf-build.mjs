// نسخة النشر على Cloudflare Pages: بينسخ docs/ إلى dist/ من غير 404.html
// (وجود 404.html في الجذر بيمنع fallback الـ SPA، فصفحة المنتج المباشرة ترد 404)
// ومن غير 200.html (ده بتاع Surge) وملفات إعداد الاستضافات التانية.
import fs from 'node:fs';
import path from 'node:path';
import { mergeQueue } from './inbox-merge.mjs';
import { genLookup } from './gen-lookup.mjs';
import { genStatic } from './gen-static.mjs';
import { genWaCatalog } from './gen-wa-catalog.mjs';
import { stampCategoryImages } from './cat-state.mjs';
import { pinDailyOrder } from './pin-cycle.mjs';

// الفورم السريع من الموبايل: بنضيف اللي فيه على المنتجات قبل أي توليد
mergeQueue(process.cwd());

const SRC = 'docs';
const OUT = 'dist';
const SKIP = new Set(['404.html', '200.html', '.nojekyll', '.surge', 'CNAME']);

// صفحة البحث بالكود بتتولّد من docs/products.json في كل نشر، فأي إضافة من
// لوحة التحكم بتوصلها مع نفس النشرة.
try {
    genLookup(process.cwd());
} catch (err) {
    console.warn('cf-build: gen-lookup اتخطّت —', err.message);
}

// كتالوج واتساب: بيتولّد من نفس المنتجات قبل النسخ، فالرد التلقائي بيفضل متزامن مع المتجر
try {
    const wa = genWaCatalog(process.cwd());
    console.log(`cf-build: wa-catalog — ${wa.count} موديل`);
} catch (err) {
    console.warn('cf-build: gen-wa-catalog اتخطّت —', err.message);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(SRC, OUT, {
    recursive: true,
    filter: (src) => (src === SRC ? true : !SKIP.has(path.basename(src))),
});

if (!fs.existsSync(path.join(OUT, 'index.html'))) throw new Error('index.html مش موجود في dist');
if (fs.existsSync(path.join(OUT, '404.html'))) throw new Error('404.html لسه موجود في dist');

// robots.txt و sitemap.xml وصفحة معاينة لكل موديل وقسم (عنوان ووصف وصورة المشاركة).
genStatic(process.cwd(), { pages: true, outDir: OUT });
console.log('cf-build: dist ->', fs.readdirSync(OUT).sort().join(', '));

// تواريخ تغيير صور الأقسام: بتتكتب في dist/ مع كل نشرة، فالموقع يعرف
// امتى أم هيما غيّرت صورة قسم ويعرضها ٣ أيام قبل ما الدوران يرجع.
try {
    stampCategoryImages({ catsPath: path.join(OUT, 'categories.json'), statePath: path.join(OUT, 'categories-state.json') });
} catch (err) {
    console.warn('cf-build: cat-state اتخطّت —', err.message);
}

// ترتيب اليوم: لو المظهر على «ثابت» والقيمة لسه فاضية، بنكتب رقم الدورة اللي كانت
// شغالة وقت ما أم هيما اختارت «ثابت» (من تاريخ آخر كوميت على theme.json).
try {
    const r = pinDailyOrder({ themePath: path.join(OUT, 'theme.json'), gitPath: 'docs/theme.json' });
    console.log('cf-build: pin-cycle —', JSON.stringify(r));
} catch (err) {
    console.warn('cf-build: pin-cycle اتخطّت —', err.message);
}
