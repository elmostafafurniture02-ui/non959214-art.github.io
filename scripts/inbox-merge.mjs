// بياخد الموديلات اللي اتكتبت في docs/inbox/queue.json (الفورم السريع من الموبايل)
// وبيضيفها على docs/products.json وقت البناء، قبل ما الصفحات والكتالوج يتولّدوا.
// القايمة في الموبايل بتفضل صغيرة (الموديلات الجديدة بس)، فزرار الإضافة قريب من الأول.
// القايمة للإضافة بس: أي كود موجود بالفعل في المنتجات بيتخطّى ومسيبينه زي ما هو،
// والقايمة الوسيطة بتتفضّى بعد النقل عشان مفيش نسخة قديمة تكتب فوق تعديل أحدث.
import fs from 'node:fs';
import path from 'node:path';

const TAIL = 'ضمان من المصنع. المقاسات والتفاصيل والسعر بنأكدهم لك من الواتساب.';
const ORDER = ['id', 'name', 'categoryId', 'short', 'priceLabel', 'priceShort', 'priceNote', 'badge', 'image', 'photos', 'fit', 'colors', 'long', 'pdpShort', 'specs', 'clip', 'preview', 'videoItem', 'clipAspect'];

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

export function normalizeProduct(raw) {
    const id = String(raw.id || '').trim().replace(/^mos-/i, 'mos-');
    if (!/^mos-\d+$/.test(id)) return null;
    if (!raw.name || !raw.categoryId || !raw.image) return null;
    const short = String(raw.short || raw.pdpShort || '').trim();
    const product = {
        id,
        name: String(raw.name).trim(),
        categoryId: String(raw.categoryId),
        short,
        priceLabel: '',
        priceShort: '',
        priceNote: '',
        badge: String(raw.badge || 'جديد').trim(),
        image: String(raw.image).trim(),
        photos: [],
        fit: raw.fit === 'contain' ? 'contain' : 'cover',
        colors: Array.isArray(raw.colors) ? raw.colors.filter((c) => c && c.name) : [],
        long: String(raw.long || '').trim() || TAIL,
        pdpShort: String(raw.pdpShort || '').trim() || short,
    };
    const photos = Array.isArray(raw.photos) ? raw.photos.filter(Boolean).map(String) : [];
    product.photos = photos.includes(product.image) ? photos : [product.image, ...photos];
    for (const extra of ['specs', 'clip', 'preview', 'videoItem', 'clipAspect']) {
        const v = raw[extra];
        if (v === undefined || v === '' || (Array.isArray(v) && v.length === 0)) continue;
        product[extra] = v;
    }
    const ordered = {};
    for (const k of ORDER) if (product[k] !== undefined) ordered[k] = product[k];
    return ordered;
}

export function mergeQueue(root = process.cwd()) {
    const queuePath = path.join(root, 'docs/inbox/queue.json');
    const dataPath = path.join(root, 'docs/products.json');
    if (!fs.existsSync(queuePath)) return { added: 0, skipped: 0 };
    let queue;
    try {
        queue = readJson(queuePath);
    } catch {
        console.warn('inbox: queue.json مش مقروء — اتخطّى');
        return { added: 0, updated: 0, error: true };
    }
    const items = Array.isArray(queue) ? queue : Array.isArray(queue.products) ? queue.products : [];
    if (items.length === 0) return { added: 0, skipped: 0 };

    const data = readJson(dataPath);
    const products = data.products;
    const index = new Map(products.map((p, i) => [String(p.id).toLowerCase(), i]));
    let added = 0;
    let skipped = 0;
    for (const raw of items) {
        const product = normalizeProduct(raw || {});
        if (!product) {
            console.warn('inbox: موديل في القايمة ناقص (كود/اسم/قسم/صورة) — اتخطّى');
            continue;
        }
        const key = product.id.toLowerCase();
        const at = index.get(key);
        if (at === undefined) {
            index.set(key, products.length);
            products.push(product);
            added += 1;
        } else {
            // الكود موجود بالفعل في المنتجات: مش بنكتب فوقه خالص.
            // الفورم السريع للإضافة بس، وأي تعديل لمنتج موجود بيتعمل من استمارة «المنتجات».
            skipped += 1;
            console.warn(`inbox: الكود ${product.id} موجود بالفعل في المنتجات — اتخطّى زي ما هو (${products[at].name})`);
        }
    }
    if (added) {
        fs.writeFileSync(dataPath, JSON.stringify(data, null, 2) + '\n');
    }
    // القايمة الوسيطة بتتفضّى بعد النقل، عشان مفيش نسخة قديمة تكتب فوق أي تعديل أحدث بعد كده.
    if (added || skipped) {
        fs.writeFileSync(queuePath, JSON.stringify({ products: [] }, null, 2) + '\n');
        console.log(`inbox: ${added} موديل جديد اتضاف، ${skipped} اتخطّى لأن كوده موجود، والقايمة الوسيطة اتفضّت — الإجمالي ${products.length}`);
    }
    return { added, skipped };
}

if (process.argv[1] && process.argv[1].endsWith('inbox-merge.mjs')) {
    mergeQueue(process.cwd());
}
