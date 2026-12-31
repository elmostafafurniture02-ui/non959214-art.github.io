// نسخة النشر على Cloudflare Pages: بينسخ docs/ إلى dist/ من غير 200.html (ده بتاع
// Surge) وملفات إعداد الاستضافات التانية.
// 404.html بقى بينزل في dist بالصفحة الحقيقية: بيمنع fallback الـ SPA، فالروابط الغلط
// بترجع 404 فعلاً. صفحات المنتجات والأقسام ملفات ثابتة موجودة، والروابط اللي بتتبني
// بالجافاسكريبت بس (زي /cart) ليها rewrite في _redirects.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { mergeQueue } from './inbox-merge.mjs';
import { genLookup } from './gen-lookup.mjs';
import { genStatic } from './gen-static.mjs';
import { genWaCatalog } from './gen-wa-catalog.mjs';
import { stampCategoryImages } from './cat-state.mjs';
import { pinDailyOrder } from './pin-cycle.mjs';

// الفورم السريع من الموبايل: بنضيف اللي فيه على المنتجات قبل أي توليد
mergeQueue(process.cwd());

// نسخة التحميل من كل فيديو (لوجو المتجر في النص): أي كليب جديد بياخد نسخته هنا
// قبل النسخ لـ dist، فمستحيل فيديو يوصل الموقع من غير نسخة تحميل. لو ffmpeg مش
// متاح على بيئة البناء بيتخطّى بصوت عالي بدل ما يوقف النشر (الزر بيرجع للأصل).
try {
    execFileSync('node', ['scripts/gen-clip-dl.mjs'], { stdio: 'inherit' });
} catch (err) {
    console.warn('cf-build: gen-clip-dl اتخطّت —', err.message);
}

const SRC = 'docs';
const OUT = 'dist';
const SKIP = new Set(['200.html', '.nojekyll', '.surge', 'CNAME']);

// صفحة البحث بالكود بتتولّد من docs/products.json في كل نشر، فأي إضافة من
// لوحة التحكم بتوصلها مع نفس النشرة.
try {
    genLookup(process.cwd());
} catch (err) {
    console.warn('cf-build: gen-lookup اتخطّت —', err.message);
}

// بصمات صور البحث بالصورة: بتتحسب بس للصور الجديدة اللي مش في docs/photo-hashes.json،
// فالنشرة بتضيف اللي اتضاف من لوحة التحكم من غير ما تعيد حساب المتجر كله.
try {
    const { genPhotoHashes } = await import('./gen-photo-hashes.mjs');
    const ph = genPhotoHashes(process.cwd());
    console.log('cf-build: photo-hashes —', ph.count, 'صورة، جديد', ph.added);
} catch (err) {
    console.warn('cf-build: photo-hashes اتخطّت —', err.message);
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

// robots.txt و sitemap.xml وصفحة معاينة لكل موديل وقسم (عنوان ووصف وصورة المشاركة).
// محتوى HTML جاهز لكل صفحة (منتجات وأقسام) + الرئيسية، بيتحط جوّه #root
let bodies = null;
try {
    const { buildBodies, injectBody } = await import('./prerender.mjs');
    bodies = await buildBodies(process.cwd(), OUT);
    const indexPath = path.join(OUT, 'index.html');
    fs.writeFileSync(indexPath, injectBody(fs.readFileSync(indexPath, 'utf8'), bodies.home));
    console.log('cf-build: صفحات جاهزة —', bodies.products.size, 'منتج،', bodies.categories.size, 'قسم، والرئيسية');
} catch (err) {
    console.warn('cf-build: prerender اتخطّت —', err.message);
}
genStatic(process.cwd(), { pages: true, outDir: OUT, bodies });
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
