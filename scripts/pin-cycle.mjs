// تثبيت ترتيب المنتجات اليومي.
// لو أم هيما اختارت «ثابت» في المظهر والقيمة لسه فاضية، بنكتب رقم دورة الضهر
// بتوقيت القاهرة اللي كانت شغالة وقت ما اختارت «ثابت» — والتاريخ بناخده من آخر
// كوميت على theme.json نفسه (مش تاريخ النشر)، عشان الرقم يفضل هو هو في كل نشرة
// والترتيب ما يتغيرش لوحده. ولما ترجع «بيتغير كل يوم» بنمسح الرقم.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

// رقم دورة الضهر بتوقيت القاهرة — نفس منطق storeNoonCycleNumber في src/data.ts
export const cycleNumberFor = (date) => {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Africa/Cairo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(date);
    const pick = (type) => parts.find((p) => p.type === type)?.value ?? '';
    const day = Math.floor(Date.parse(`${pick('year')}-${pick('month')}-${pick('day')}T00:00:00Z`) / 86400000);
    return Number(pick('hour')) < 12 ? day - 1 : day;
};

const lastCommitDate = (gitPath) => {
    try {
        const iso = execFileSync('git', ['log', '-1', '--format=%cI', '--', gitPath], {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
        }).trim();
        const when = iso ? new Date(iso) : null;
        return when && !Number.isNaN(when.getTime()) ? when : null;
    } catch {
        return null;
    }
};

export function pinDailyOrder({ themePath, gitPath = 'docs/theme.json', now = new Date() } = {}) {
    const theme = JSON.parse(fs.readFileSync(themePath, 'utf8'));
    const fixed = theme.dailyOrderMode === 'fixed';

    if (!fixed) {
        if ('pinnedCycle' in theme) {
            delete theme.pinnedCycle;
            fs.writeFileSync(themePath, `${JSON.stringify(theme, null, 2)}\n`);
            return { changed: true, mode: 'auto', pinned: null };
        }
        return { changed: false, mode: 'auto', pinned: null };
    }

    const existing = Number(theme.pinnedCycle);
    if (Number.isFinite(existing) && existing > 0) {
        return { changed: false, mode: 'fixed', pinned: Math.trunc(existing) };
    }

    const from = lastCommitDate(gitPath) || now;
    const pinned = cycleNumberFor(from);
    theme.pinnedCycle = pinned;
    fs.writeFileSync(themePath, `${JSON.stringify(theme, null, 2)}\n`);
    return { changed: true, mode: 'fixed', pinned, from: from.toISOString() };
}
