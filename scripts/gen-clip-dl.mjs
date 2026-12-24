// نسخة التحميل من كل فيديو في المتجر: نفس الفيديو + لوجو المتجر الشفاف في النص (٤٥٪).
// الفيديو المعروض في المتجر بيفضل نضيف زي ما هو — النسخة دي بتتبني في مجلد منفصل
// (docs/photos/clips/dl) وزر «تحميل الفيديو» في صفحة المنتج بيقرأها من المانيفست.
//
// بيشتغل تلقائي في البناء (npm run build) وفي نشر كلاودفلير (build:cf)، وكمان
// كخطوة قبل الكوميت (.githooks/pre-commit)، فأي كليب جديد بياخد نسخته لوحده.
//
// الاستخدام:
//   node scripts/gen-clip-dl.mjs           # يعمل الناقص ويحدّث المانيفست
//   node scripts/gen-clip-dl.mjs --check   # يفحص بس؛ يخرج بكود ١ لو فيه ناقص
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const CLIPS = path.join(ROOT, 'docs', 'photos', 'clips');
const DL = path.join(CLIPS, 'dl');
const MANIFEST = path.join(DL, 'manifest.json');
const LOGO = path.join(ROOT, 'docs', 'photos', 'logo.webp');
const LOGO_AR = 341 / 512;
const CRF = process.env.CLIP_DL_CRF || '28';
const PRESET = process.env.CLIP_DL_PRESET || 'veryfast';
const CHECK = process.argv.includes('--check');

const has = (bin) => spawnSync(bin, ['-version'], { stdio: 'ignore' }).status === 0;

function probe(file) {
    const r = spawnSync('ffprobe', ['-v', 'error', '-print_format', 'json',
        '-show_entries', 'format=duration:stream=codec_type,width,height', file],
        { encoding: 'utf8' });
    if (r.status !== 0) throw new Error('ffprobe: ' + String(r.stderr || '').trim().slice(0, 200));
    const j = JSON.parse(r.stdout || '{}');
    const v = (j.streams || []).find((s) => s.codec_type === 'video');
    if (!v) throw new Error('no video stream');
    const audio = (j.streams || []).some((s) => s.codec_type === 'audio');
    return { w: Number(v.width), h: Number(v.height), dur: Number((j.format || {}).duration || 0), audio };
}

const even = (x) => { const n = Math.round(x); return n - (n % 2); };

function isFresh(src, out) {
    try {
        if (!fs.existsSync(out)) return false;
        if (fs.statSync(out).mtimeMs < fs.statSync(src).mtimeMs) return false;
        const s = probe(src), o = probe(out);
        return o.w === s.w && o.h === s.h && Math.abs(o.dur - s.dur) <= 0.1 && !o.audio;
    } catch { return false; }
}

function make(src, out) {
    const s = probe(src);
    let lw = even(s.w * 0.375);
    let lh = even(lw * LOGO_AR);
    if (lh > s.h * 0.55) { lh = even(s.h * 0.55); lw = even(lh / LOGO_AR); }
    const tmp = out + '.part';
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-i', LOGO,
        '-filter_complex',
        `[1:v]scale=${lw}:${lh},format=rgba,colorchannelmixer=aa=0.45[lg];[0:v][lg]overlay=(W-w)/2:(H-h)/2:format=auto`,
        '-an', '-c:v', 'libx264', '-crf', CRF, '-preset', PRESET, '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart', '-map_metadata', '-1', '-f', 'mp4', tmp], { encoding: 'utf8' });
    if (r.status !== 0) {
        if (fs.existsSync(tmp)) fs.rmSync(tmp, { force: true });
        throw new Error('ffmpeg: ' + String(r.stderr || '').trim().slice(0, 250));
    }
    const o = probe(tmp);
    const bad = [];
    if (o.w !== s.w || o.h !== s.h) bad.push(`dims ${s.w}x${s.h} -> ${o.w}x${o.h}`);
    if (Math.abs(o.dur - s.dur) > 0.1) bad.push(`dur ${s.dur} -> ${o.dur}`);
    if (o.audio) bad.push('audio present');
    if (bad.length) { fs.rmSync(tmp, { force: true }); throw new Error(bad.join('; ')); }
    fs.renameSync(tmp, out);
    return { logo: `${lw}x${lh}`, bytes: fs.statSync(out).size };
}

function main() {
    if (!fs.existsSync(CLIPS)) { console.log('gen-clip-dl: مفيش مجلد كليبات — اتخطّى'); return 0; }
    fs.mkdirSync(DL, { recursive: true });
    const clips = fs.readdirSync(CLIPS).filter((f) => f.toLowerCase().endsWith('.mp4')).sort();
    const missing = clips.filter((f) => !isFresh(path.join(CLIPS, f), path.join(DL, f)));

    if (CHECK) {
        console.log(`gen-clip-dl --check: ${clips.length} كليب، ناقص أو قديم: ${missing.length}`);
        for (const f of missing.slice(0, 20)) console.log('  - ' + f);
        return missing.length ? 1 : 0;
    }

    if (missing.length && (!has('ffmpeg') || !has('ffprobe'))) {
        console.warn(`gen-clip-dl: ffmpeg مش متاح — ${missing.length} كليب من غير نسخة تحميل (اتخطّى)`);
    } else {
        let done = 0, failed = 0;
        for (const f of missing) {
            try { const r = make(path.join(CLIPS, f), path.join(DL, f)); done++; console.log(`gen-clip-dl: ${f} -> ${r.logo}, ${(r.bytes / 1024).toFixed(0)}KB`); }
            catch (e) { failed++; console.error(`gen-clip-dl: ${f} فشل — ${e.message}`); }
        }
        if (missing.length) console.log(`gen-clip-dl: اتعمل ${done}، فشل ${failed}`);
    }

    const ready = clips.filter((f) => fs.existsSync(path.join(DL, f)));
    const prev = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')).clips || [] : [];
    const body = JSON.stringify({ clips: ready }) + '\n';
    if (body !== (fs.existsSync(MANIFEST) ? fs.readFileSync(MANIFEST, 'utf8') : '')) {
        fs.writeFileSync(MANIFEST, body);
        console.log(`gen-clip-dl: المانيفست اتحدّث — ${ready.length} كليب (كان ${prev.length})`);
    }
    return 0;
}

process.exit(main());
