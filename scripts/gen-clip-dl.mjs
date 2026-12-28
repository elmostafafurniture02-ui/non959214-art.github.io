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
// نسخة شكل نسخة التحميل: ٢ = لوجو في النص + شريط الكود والرقم تحت. لو النسخة اتغيّرت
// كل الكليبات القديمة بتتعاد تلقائيًا عشان يبقى الشكل واحد على كل الفيديوهات.
const VERSION = 2;
const VER_FILE = path.join(DL, '.version');

const has = (bin) => spawnSync(bin, ['-version'], { stdio: 'ignore' }).status === 0;
const BAR_PY = path.join(ROOT, 'scripts', 'clip-bar.py');
const PRODUCTS = path.join(ROOT, 'docs', 'products.json');
const WM_BAR_REF_W = 720;
const WM_BAR_REF_H = 104;

// كود الموديل زي ما صفحة المنتج بتعرضه: MOS + الرقم، وإلا الآي دي مرفوع بحروف كبيرة.
function codeMap() {
    const map = new Map();
    try {
        const raw = JSON.parse(fs.readFileSync(PRODUCTS, 'utf8'));
        const arr = Array.isArray(raw) ? raw : (raw.products || []);
        for (const p of arr) {
            if (!p || !p.clip) continue;
            const file = String(p.clip).split('/').pop();
            const m = String(p.name || '').match(/MOS\s*\d+/i);
            const code = (m ? m[0] : String(p.id || file.replace(/\.mp4$/i, ''))).replace(/\s+/g, '').toUpperCase();
            map.set(file, code);
        }
    } catch { /* من غير الأكواد بنكتب اسم الملف */ }
    return map;
}

// الشريط اللي تحت (أسود ٤٣٪ + لوجو + رقم الواتس + الكود) زي شريط صورة المنتج بالظبط.
function makeBar(w, h, code) {
    const barH = Math.round(Math.min(w * (WM_BAR_REF_H / WM_BAR_REF_W), h * 0.12));
    const height = Math.max(barH, Math.min(Math.round(h * 0.06), 120));
    const out = path.join(DL, `.bar-${process.pid}-${Math.random().toString(36).slice(2, 8)}.png`);
    const r = spawnSync('python3', [BAR_PY, '--w', String(w), '--h', String(height), '--code', code,
        '--logo', LOGO, '--out', out], { encoding: 'utf8' });
    if (r.status !== 0 || !fs.existsSync(out)) {
        if (fs.existsSync(out)) fs.rmSync(out, { force: true });
        return null;
    }
    return { file: out, height };
}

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

function dlVersionOk() {
    try { return fs.readFileSync(VER_FILE, 'utf8').trim() === String(VERSION); } catch { return false; }
}

function isFresh(src, out) {
    if (!dlVersionOk()) return false;
    try {
        if (!fs.existsSync(out)) return false;
        if (fs.statSync(out).mtimeMs < fs.statSync(src).mtimeMs) return false;
        const s = probe(src), o = probe(out);
        return o.w === s.w && o.h === s.h && Math.abs(o.dur - s.dur) <= 0.1 && !o.audio;
    } catch { return false; }
}

function make(src, out, code) {
    const s = probe(src);
    let lw = even(s.w * 0.375);
    let lh = even(lw * LOGO_AR);
    if (lh > s.h * 0.55) { lh = even(s.h * 0.55); lw = even(lh / LOGO_AR); }
    const tmp = out + '.part';
    const bar = makeBar(s.w, s.h, code || path.basename(out, path.extname(out)).toUpperCase());
    const filter = bar
        ? `[1:v]scale=${lw}:${lh},format=rgba,colorchannelmixer=aa=0.45[lg];`
            + `[0:v][lg]overlay=(W-w)/2:(H-h)/2[base];[base][2:v]overlay=0:H-h:format=auto`
        : `[1:v]scale=${lw}:${lh},format=rgba,colorchannelmixer=aa=0.45[lg];`
            + `[0:v][lg]overlay=(W-w)/2:(H-h)/2:format=auto`;
    const args = ['-v', 'error', '-y', '-i', src, '-i', LOGO];
    if (bar) args.push('-i', bar.file);
    args.push('-filter_complex', filter,
        '-an', '-c:v', 'libx264', '-crf', CRF, '-preset', PRESET, '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart', '-map_metadata', '-1', '-f', 'mp4', tmp);
    const r = spawnSync('ffmpeg', args, { encoding: 'utf8' });
    if (bar) fs.rmSync(bar.file, { force: true });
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
    const only = process.env.CLIP_DL_ONLY ? new RegExp(process.env.CLIP_DL_ONLY) : null;
    const missing = clips.filter((f) => (!only || only.test(f)) && !isFresh(path.join(CLIPS, f), path.join(DL, f)));

    if (CHECK) {
        console.log(`gen-clip-dl --check: ${clips.length} كليب، ناقص أو قديم: ${missing.length}`);
        for (const f of missing.slice(0, 20)) console.log('  - ' + f);
        return missing.length ? 1 : 0;
    }

    if (missing.length && (!has('ffmpeg') || !has('ffprobe'))) {
        console.warn(`gen-clip-dl: ffmpeg مش متاح — ${missing.length} كليب من غير نسخة تحميل (اتخطّى)`);
    } else {
        let done = 0, failed = 0;
        const codes = codeMap();
        for (const f of missing) {
            try { const r = make(path.join(CLIPS, f), path.join(DL, f), codes.get(f)); done++; console.log(`gen-clip-dl: ${f} -> ${r.logo}, ${(r.bytes / 1024).toFixed(0)}KB`); }
            catch (e) { failed++; console.error(`gen-clip-dl: ${f} فشل — ${e.message}`); }
        }
        if (missing.length) console.log(`gen-clip-dl: اتعمل ${done}، فشل ${failed}`);
    }

    try { fs.writeFileSync(VER_FILE, String(VERSION) + '\n'); } catch { /* مش مؤثر */ }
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
