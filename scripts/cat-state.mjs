// تواريخ تغيير صورة القسم: بنقارن صورة كل قسم في categories.json بالحالة المحفوظة،
// وأول ما الصورة تتغير بنسجّل تاريخ التغيير. الموقع بيستخدم التاريخ ده عشان
// يعرض الصورة اللي أم هيما اختارتها ٣ أيام، وبعدها الدوران يرجع يكمل لوحده.
import fs from 'node:fs';
import path from 'node:path';

export function stampCategoryImages({ catsPath, statePath, now = new Date() }) {
    let cats = { categories: [] };
    try {
        cats = JSON.parse(fs.readFileSync(catsPath, 'utf8'));
    } catch {
        return null;
    }
    let prev = {};
    try {
        prev = JSON.parse(fs.readFileSync(statePath, 'utf8')) || {};
    } catch {
        prev = {};
    }
    const stamp = now.toISOString();
    const next = {};
    for (const c of cats.categories || []) {
        const id = String(c.id);
        const image = String(c.image || '');
        const old = prev[id];
        if (!old) {
            // أول مرة: مفيش تاريخ، فمفيش أي تغيير في سلوك الموقع
            next[id] = { image, changedAt: '' };
        } else if (old.image !== image) {
            next[id] = { image, changedAt: stamp };
        } else {
            next[id] = { image, changedAt: old.changedAt || '' };
        }
    }
    fs.mkdirSync(path.dirname(statePath), { recursive: true });
    fs.writeFileSync(statePath, JSON.stringify(next, null, 2) + '\n');
    return next;
}
