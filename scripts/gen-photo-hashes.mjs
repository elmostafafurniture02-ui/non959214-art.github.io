// بصمة صور المتجر لميزة «بحث بالصورة».
//
// بنحسب لكل صورة منتج وصف صغير جدًا (٤٤ بايت) ونحفظهم في docs/photo-hashes.json،
// وصفحة /photo-search/ بتحمّل الملف ده في الموبايل وتحسب نفس الوصف لصورة العميلة
// وتقارن. مفيش سيرفر ومفيش خدمة مدفوعة: المقارنة كلها في المتصفح.
//
// الوصف (لازم يفضل متطابق مع اللي في docs/photo-search/index.html):
//   ١) الصورة بتتصغّر لـ ٥١٢×٥١٢ بمتوسط المساحة، وبعدين لـ ٣٢×٣٢.
//   ٢) من الـ٣٢×٣٢ بنطلع شبكة ٨×٨ سطوع (متوسط كل ٤×٤ بكسل)، ونطرح المتوسط
//      ونقسم على الانحراف المعياري، وبعدين نكمّم كل قيمة لـ٤ بيت (٦٤ قيمة = ٣٢ بايت).
//   ٣) لون الصورة: متوسط R,G,B لأربع أرباع (١٦×١٦) = ١٢ بايت.
//   ٤) الناتج ٤٤ بايت base64url.
//
// الحساب تدريجي: أي صورة ليها بصمة بالفعل مش بتتحسب تاني، فالنشرة على كلاودفلير
// بتضيف بس الصور الجديدة. لو أي صورة مش قابلة للقراءة بتتخطى من غير ما توقف النشر.

import fs from 'node:fs';
import path from 'node:path';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const INDEX_PATH = 'docs/photo-hashes.json';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function decodeImage(file) {
    const buf = fs.readFileSync(file);
    const ext = path.extname(file).toLowerCase();
    if (ext === '.png') {
        const png = PNG.sync.read(buf);
        return { width: png.width, height: png.height, data: png.data };
    }
    if (ext === '.jpg' || ext === '.jpeg') {
        const img = jpeg.decode(buf, { useTArray: true, formatAsRGBA: true });
        return { width: img.width, height: img.height, data: img.data };
    }
    return null; // webp/gif وأي حاجة تانية بتتخطى
}

// متوسط المساحة: بياخد بكسل خام (stride 4 = RGBA أو 3 = RGB) وبيرجّع n×n×3
function boxRGB(flat, W, H, stride, n) {
    const out = new Uint8Array(n * n * 3);
    for (let y = 0; y < n; y++) {
        const y0 = Math.floor((y * H) / n);
        const y1 = Math.max(y0 + 1, Math.floor(((y + 1) * H) / n));
        for (let x = 0; x < n; x++) {
            const x0 = Math.floor((x * W) / n);
            const x1 = Math.max(x0 + 1, Math.floor(((x + 1) * W) / n));
            let r = 0, g = 0, b = 0, c = 0;
            for (let sy = y0; sy < y1; sy++) {
                let i = (sy * W + x0) * stride;
                for (let sx = x0; sx < x1; sx++, i += stride) {
                    r += flat[i]; g += flat[i + 1]; b += flat[i + 2]; c++;
                }
            }
            const o = (y * n + x) * 3;
            out[o] = Math.round(r / c);
            out[o + 1] = Math.round(g / c);
            out[o + 2] = Math.round(b / c);
        }
    }
    return out;
}

// من شبكة ٣٢×٣٢ RGB لوصف ٤٤ بايت
export function describe(rgb32) {
    // ١) شبكة ٨×٨ سطوع
    const g8 = new Float64Array(64);
    for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
            let s = 0;
            for (let dy = 0; dy < 4; dy++) {
                for (let dx = 0; dx < 4; dx++) {
                    const o = ((y * 4 + dy) * 32 + (x * 4 + dx)) * 3;
                    s += 0.299 * rgb32[o] + 0.587 * rgb32[o + 1] + 0.114 * rgb32[o + 2];
                }
            }
            g8[y * 8 + x] = s / 16;
        }
    }
    let mu = 0;
    for (let i = 0; i < 64; i++) mu += g8[i];
    mu /= 64;
    let sd = 0;
    for (let i = 0; i < 64; i++) sd += (g8[i] - mu) ** 2;
    sd = Math.sqrt(sd / 64);
    if (sd < 1.5) sd = 1.5; // صورة سادة: منقسمش على صفر

    const bytes = new Uint8Array(44);
    for (let i = 0; i < 32; i++) {
        const a = clamp(Math.round(((g8[i * 2] - mu) / sd) * 3.5 + 8), 0, 15);
        const b = clamp(Math.round(((g8[i * 2 + 1] - mu) / sd) * 3.5 + 8), 0, 15);
        bytes[i] = (a << 4) | b;
    }
    // ٢) لون أربع أرباع
    let k = 32;
    for (let qy = 0; qy < 2; qy++) {
        for (let qx = 0; qx < 2; qx++) {
            let r = 0, g = 0, b = 0, c = 0;
            for (let y = qy * 16; y < qy * 16 + 16; y++) {
                for (let x = qx * 16; x < qx * 16 + 16; x++) {
                    const o = (y * 32 + x) * 3;
                    r += rgb32[o]; g += rgb32[o + 1]; b += rgb32[o + 2]; c++;
                }
            }
            bytes[k++] = Math.round(r / c);
            bytes[k++] = Math.round(g / c);
            bytes[k++] = Math.round(b / c);
        }
    }
    return Buffer.from(bytes).toString('base64url');
}

export function describeFile(file) {
    const img = decodeImage(file);
    if (!img) return null;
    const mid = boxRGB(img.data, img.width, img.height, 4, 512);
    return describe(boxRGB(mid, 512, 512, 3, 32));
}

function loadIndex() {
    try {
        const d = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
        if (Array.isArray(d.items)) return d;
    } catch { /* أول مرة */ }
    return { v: 1, items: [] };
}

export function genPhotoHashes(root = process.cwd()) {
    process.chdir(root);
    const products = JSON.parse(fs.readFileSync('docs/products.json', 'utf8')).products || [];
    const index = loadIndex();
    const known = new Map(index.items.map((it) => [it[1], it]));

    // الصور المطلوبة فعلًا (نشيل اللي اتشال من المتجر)
    const wanted = new Set();
    for (const p of products) {
        const list = (p.photos && p.photos.length ? p.photos : [p.image]).filter(Boolean);
        for (const rel of list) if (rel.startsWith('/photos/')) wanted.add(rel);
    }

    const items = [];
    let added = 0, missing = 0;
    for (const p of products) {
        const list = (p.photos && p.photos.length ? p.photos : [p.image]).filter(Boolean);
        for (const rel of list) {
            if (!rel.startsWith('/photos/') || !wanted.has(rel)) continue;
            wanted.delete(rel);
            const prev = known.get(rel);
            if (prev && prev[0] === p.id) { items.push(prev); continue; }
            const file = path.join('docs', rel);
            if (!fs.existsSync(file)) { missing++; continue; }
            let desc = null;
            try { desc = describeFile(file); } catch { desc = null; }
            if (!desc) { missing++; continue; }
            items.push([p.id, rel, String(p.categoryId || ''), desc]);
            added++;
        }
    }
    // صور منتجات ملهاش سطر (نادر): نحافظ عليها لو ملفها موجود
    for (const [rel, it] of known) {
        if (wanted.has(rel) && fs.existsSync(path.join('docs', rel))) items.push(it);
    }

    const out = { v: 1, items };
    const text = JSON.stringify(out);
    const before = fs.existsSync(INDEX_PATH) ? fs.readFileSync(INDEX_PATH, 'utf8') : '';
    if (text !== before) fs.writeFileSync(INDEX_PATH, text);
    return { count: items.length, added, skipped: missing, bytes: text.length, changed: text !== before };
}

if (process.argv[1] && process.argv[1].endsWith('gen-photo-hashes.mjs')) {
    const t = Date.now();
    const r = genPhotoHashes(process.cwd());
    console.log('gen-photo-hashes:', JSON.stringify(r), `${Date.now() - t}ms`);
}
