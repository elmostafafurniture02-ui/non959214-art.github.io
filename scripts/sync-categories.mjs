// قايمة الأقسام في .pages.yml: خانة «القسم» في استمارة المنتج بتتولّد من docs/categories.json.
// لو المدير ضاف قسم جديد من صفحة «الأقسام» في اللوحة، القايمة بتتحدّث لوحدها (جيتهاب أكشنز
// بيشغّل السكريبت ده على أي تغيير في categories.json). ينفع يتشغّل بإيد كمان:
//   node scripts/sync-categories.mjs
import fs from 'node:fs';
import path from 'node:path';

const START = '# categories-select:start';
const END = '# categories-select:end';
const PAGES = '.pages.yml';
const CATS = 'docs/categories.json';

const indent = (n) => ' '.repeat(n);
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

export function buildBlock(categories, pad) {
    const lines = [
        `${indent(pad)}${START} — بيتولّد من ${CATS} بـ scripts/sync-categories.mjs، متعدلوش بإيد`,
        `${indent(pad)}- name: categoryId`,
        `${indent(pad + 2)}label: القسم`,
        `${indent(pad + 2)}type: select`,
        `${indent(pad + 2)}required: true`,
        `${indent(pad + 2)}options:`,
        `${indent(pad + 4)}values:`,
    ];
    for (const c of categories) {
        lines.push(`${indent(pad + 6)}- value: ${q(c.id)}`);
        lines.push(`${indent(pad + 8)}label: ${q(c.name)}`);
    }
    lines.push(`${indent(pad + 2)}description: 'اختاري اسم القسم من القايمة. الكود اللي الموقع بيفهمه بيتحفظ لوحده.'`);
    lines.push(`${indent(pad)}${END}`);
    return lines.join('\n');
}

export function syncCategories(root = process.cwd()) {
    const catsPath = path.join(root, CATS);
    const pagesPath = path.join(root, PAGES);
    const cats = JSON.parse(fs.readFileSync(catsPath, 'utf8')).categories || [];
    if (!cats.length) throw new Error('categories.json فاضي — مش هكتب قايمة فاضية');
    const src = fs.readFileSync(pagesPath, 'utf8');
    const lines = src.split('\n');
    const out = [];
    let blocks = 0;
    let i = 0;
    while (i < lines.length) {
        const line = lines[i];
        if (line.includes(START)) {
            const pad = line.length - line.trimStart().length;
            let j = i;
            while (j < lines.length && !lines[j].includes(END)) j += 1;
            if (j >= lines.length) throw new Error('marker النهاية مش موجود في .pages.yml');
            out.push(buildBlock(cats, pad));
            blocks += 1;
            i = j + 1;
            continue;
        }
        out.push(line);
        i += 1;
    }
    if (!blocks) throw new Error('مفيش markers في .pages.yml — مفيش حاجة اتغيرت');
    const next = out.join('\n');
    const changed = next !== src;
    if (changed) fs.writeFileSync(pagesPath, next);
    return { blocks, changed, categories: cats.length };
}

if (process.argv[1] && process.argv[1].endsWith('sync-categories.mjs')) {
    const r = syncCategories(process.cwd());
    console.log(`sync-categories: ${r.categories} قسم في ${r.blocks} مكان — ${r.changed ? 'اتكتب' : 'مفيش تغيير'}`);
}
