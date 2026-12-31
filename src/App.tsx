import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { sunArc, testInstant, previewInstant } from './sun';
import { STORE_LOGO } from './storeLogoData';
import { lazy, Suspense } from 'react';
const Room3DLazy = lazy(() => import('./Room3D'));
const GuessRoomLazy = lazy(() => import('./GuessRoom'));
const FactoryTourLazy = lazy(() => import('./FactoryTour'));
const ProfileLazy = lazy(() => import('./Profile'));

// «بروفايل بيتك» بيتشغّل ويطفى من لوحة التحكم: مفتاح في «المظهر» (theme.json → profile).
// «hide» = مفيش أي لينك ليها في المتجر خالص (لا الرئيسية ولا صفحة التجارب) والصفحة نفسها بترجع للرئيسية.
function profileOn(): boolean {
    const t = (globalThis as any).__STORE_THEME__;
    return !!t && t.profile === 'show';
}
const defaultLogo = '/photos/logo.webp';
// اللوجو بيتغيّر من لوحة التحكم (theme.json)؛ ولو مفيش قيمة بنستخدم لوجو الموقع الأصلي.
const logo = (() => {
    const t = (globalThis as any).__STORE_THEME__;
    const custom = t && typeof t.logo === 'string' ? t.logo.trim() : '';
    return custom || defaultLogo;
})();
/* ---------- تنزيل الصور بعلامة مائية: كود الموديل + لوجو المتجر، من المتصفح نفسه ---------- */
function loadImgEl(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('image-load-failed'));
        img.src = src;
    });
}

// نسخة التحميل من الفيديو: فيها لوجو المتجر الشفاف في النص (٤٥٪).
// الفيديو اللي بيتفرج عليه في المتجر بيفضل نضيف، واللوجو بيبان في الملف اللي بينزل بس.
let clipDlManifest: Promise<Set<string>> | null = null;
function loadClipDl(): Promise<Set<string>> {
    if (!clipDlManifest) {
        clipDlManifest = fetch('/photos/clips/dl/manifest.json')
            .then((r) => (r.ok ? r.json() : { clips: [] }))
            .then((j: any) => new Set<string>(Array.isArray(j && j.clips) ? j.clips : []))
            .catch(() => new Set<string>());
    }
    return clipDlManifest;
}
function clipDownloadHref(clip: string, withLogo: Set<string>): string {
    const i = clip.lastIndexOf('/');
    const file = clip.slice(i + 1);
    return withLogo.has(file) ? `${clip.slice(0, i)}/dl/${file}` : clip;
}

// الشريط زي شريط الفيديو بالظبط: أسود شفاف بعرض الصورة، وفيه اللوجو + رقم الواتس + كود الموديل.
// نفس نسب شريط الفيديو (720×104 للكليب 720 عرض) عشان الصورة والفيديو يطلعوا بشكل واحد.
const WA_PHONE = '01099146879';
const WM_BAR_W = 720;
const WM_BAR_H = 104;

async function downloadWatermarked(src: string, code: string) {
    const img = await loadImgEl(src);
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, 0, 0);
    const W = canvas.width;
    const H = canvas.height;

    let lg: HTMLImageElement | null = null;
    try {
        lg = await loadImgEl(logo);
    } catch {
        lg = null;
    }
    const fontOf = (px: number, s: number) =>
        `700 ${Math.max(9, Math.round(px * s))}px "DejaVu Sans", Verdana, Arial, sans-serif`;

    // ارتفاع الشريط: بنسبة عرض الصورة زي الفيديو، ومش أكبر من 12% من ارتفاع الصورة.
    let barH = Math.round(Math.min(W * (WM_BAR_H / WM_BAR_W), H * 0.12));
    barH = Math.max(barH, Math.min(Math.round(H * 0.06), 120));

    const measure = (s: number) => {
        const logoH = Math.round(66 * s);
        const lw = lg ? Math.round(lg.naturalWidth * (logoH / lg.naturalHeight)) : 0;
        ctx.font = fontOf(34, s);
        const pw = ctx.measureText(WA_PHONE).width;
        ctx.font = fontOf(30, s);
        const cw = ctx.measureText(code).width;
        const need = (lg ? lw + 26 * s : 0) + pw + 28 * s + cw + 44 * s;
        return { logoH, lw, need };
    };

    // لو الصورة ضيقة والكتابة مش هتلاقي مكان، بنصغّر الشريط لحد ما تدخل.
    let s = barH / WM_BAR_H;
    for (let i = 0; i < 4; i++) {
        const m = measure(s);
        if (m.need <= W * 0.94) break;
        s = s * ((W * 0.94) / m.need);
        barH = Math.round(WM_BAR_H * s);
    }
    const { logoH, lw } = measure(s);

    // الشريط نفسه
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.43)';
    ctx.fillRect(0, H - barH, W, barH);
    ctx.restore();

    // لوجو تاني شفاف في نص الصورة، عشان لو حد قص الشريط اللي تحت يفضل فيه علامة للمتجر.
    // من غير أي كتابة معاه، وعرضه ٣٧٪ من عرض الصورة، وبشفافية ٢٠٪.
    if (lg) {
        let cw = Math.round(W * 0.375);
        let ch = Math.round(cw * (lg.naturalHeight / lg.naturalWidth));
        const maxH = Math.round(H * 0.55);
        if (ch > maxH) {
            ch = maxH;
            cw = Math.round(ch * (lg.naturalWidth / lg.naturalHeight));
        }
        ctx.save();
        ctx.globalAlpha = 0.2;
        ctx.drawImage(lg, Math.round((W - cw) / 2), Math.round((H - ch) / 2), cw, ch);
        ctx.restore();
    }

    const mid = H - barH / 2;
    let x = W - Math.round(22 * s);
    if (lg) {
        ctx.drawImage(lg, Math.round(x - lw), Math.round(mid - logoH / 2), lw, logoH);
        x -= lw + Math.round(26 * s);
    }
    ctx.save();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = fontOf(34, s);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(WA_PHONE, x, mid);
    x -= ctx.measureText(WA_PHONE).width + Math.round(28 * s);
    ctx.font = fontOf(30, s);
    ctx.fillStyle = '#d4b87f';
    ctx.fillText(code, x, mid);
    ctx.restore();

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${code}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
}

const mapImg = '/photos/map-minya.jpg';
const phHeroDefault = '/photos/hero-living-room.jpg';
// صورة الهيدر بتتغيّر من لوحة التحكم (theme.json → hero)؛ ولو مفيش قيمة بنستخدم صورة المتجر الأصلية.
const themeRaw = (globalThis as any).__STORE_THEME__;
const themeStr = (key: string): string => {
    const v = themeRaw && typeof themeRaw[key] === 'string' ? themeRaw[key].trim() : '';
    return v;
};
const phHero = themeStr('hero') || phHeroDefault;
// المناسبات (بانر + زينة): فاضيين افتراضيًا، ولو فاضيين مفيش أي عنصر بيتضاف للصفحة.
const seasonBanner = themeStr('seasonBanner');
const seasonDecor = themeStr('seasonDecor');
// زينة الفوانيس: مفتاح تشغيل/إيقاف من لوحة التحكم. لو مقفول مفيش أي عنصر بيتضاف للصفحة.
const themeBool = (key: string): boolean => {
    const v = themeRaw && (themeRaw as any)[key];
    return v === true || v === 'true';
};

// قيم theme.json بتتقرأ وقت الرسم، مش وقت تحميل الملف: الملف بيوصل بعد ما الكود يشتغل،
// وأي قراءة مرة واحدة فوق كانت بتخلي الزينة والبانر وأي مفتاح من اللوحة مش بيظهر على الموقع.
const themeStore: { current: Record<string, any>; listeners: Set<() => void> } = {
    current: (themeRaw && typeof themeRaw === 'object' ? themeRaw : {}) as Record<string, any>,
    listeners: new Set(),
};
function setLiveTheme(t: any) {
    themeStore.current = (t && typeof t === 'object' && !Array.isArray(t) ? t : {}) as Record<string, any>;
    themeStore.listeners.forEach((f) => f());
}
function useTheme(): Record<string, any> {
    const [, bump] = useState(0);
    useEffect(() => {
        const f = () => bump((v) => v + 1);
        themeStore.listeners.add(f);
        const sync = () => setLiveTheme((globalThis as any).__STORE_THEME__);
        const t1 = setTimeout(sync, 250);
        const t2 = setTimeout(sync, 1200);
        window.addEventListener('store-theme', sync);
        sync();
        return () => {
            themeStore.listeners.delete(f);
            clearTimeout(t1);
            clearTimeout(t2);
            window.removeEventListener('store-theme', sync);
        };
    }, []);
    return themeStore.current;
}
const themeStrOf = (t: Record<string, any>, key: string): string =>
    t && typeof t[key] === 'string' ? (t[key] as string).trim() : '';

/* ---------- عبارة المناسبة: خانة نص في «المظهر»، تظهر في نص الصفحة الرئيسية ---------- */
const PHRASE_FONTS: Record<string, string> = {
    naskh: '"NotoNaskh", "Cairo", serif',
    ruqaa: '"ArefRuqaa", "Cairo", serif',
    kufi: '"NotoKufi", "Cairo", sans-serif',
};
const PHRASE_SIZES: Record<string, string> = { sm: '18px', md: '24px', lg: '31px' };
// ألوان بأسماء عربية بسيطة، والافتراضي ذهبي المتجر (أصفر). الأسود عليه هالة فاتحة عشان يبان على الخلفية الغامقة.
const PHRASE_COLORS: Record<string, { color: string; glow?: string }> = {
    yellow: { color: '#f5d34a' },
    white: { color: '#ffffff' },
    brown: { color: '#c08a52' },
    black: { color: '#151515', glow: '0 0 12px rgba(255,255,255,.75), 0 0 3px rgba(255,255,255,.9)' },
};

function OccasionPhrase() {
    const theme = useTheme();
    let text = themeStrOf(theme, 'occasionText');
    let font = themeStrOf(theme, 'occasionFont').toLowerCase();
    let size = themeStrOf(theme, 'occasionSize').toLowerCase();
    let color = themeStrOf(theme, 'occasionColor');
    try {
        const q = new URLSearchParams(window.location.search);
        if (q.get('phrase')) text = q.get('phrase') as string;
        if (q.get('pfont')) font = (q.get('pfont') as string).toLowerCase();
        if (q.get('psize')) size = (q.get('psize') as string).toLowerCase();
        if (q.get('pcolor')) color = (q.get('pcolor') as string);
    } catch {
        /* مش مشكلة */
    }
    if (!text) return null;
    const family = PHRASE_FONTS[font] || PHRASE_FONTS.naskh;
    const fontSize = PHRASE_SIZES[size] || PHRASE_SIZES.md;
    const picked = PHRASE_COLORS[color] || PHRASE_COLORS.yellow;
    return (
        <div className="store-phrase" role="note">
            <p className="store-phrase-txt" style={{ fontFamily: family, fontSize, color: picked.color, textShadow: picked.glow || undefined }}>
                {text}
            </p>
        </div>
    );
}

/* ---------- زينة المناسبات: رسومات SVG بذهبي المتجر، صغيرة على الجناب ---------- */
const OCCASION_ART: Record<string, JSX.Element> = {
    // فانوس بألوانه: نحاسي دافي وقزاز أحمر، مش ذهبي المتجر.
    ramadan: (
        <svg viewBox="0 0 60 110">
            <path d="M30 0v9" stroke="#a9822f" strokeWidth="2" />
            <path d="M22 11h16l3 6H19z" fill="#c99a3c" />
            <path d="M18 17h24l4 10-5 42H19l-5-42z" fill="#e2a83e" />
            <path d="M23 25h14l3 8-3 28H23l-3-28z" fill="#c0392b" />
            <path d="M24 34h12M24 44h12M24 54h12" stroke="#f3cd74" strokeWidth="1.6" />
            <path d="M20 69h20l2 7H18z" fill="#c99a3c" />
            <circle cx="30" cy="82" r="3.4" fill="#c99a3c" />
        </svg>
    ),
    // بلونات ملوّنة
    eid: (
        <svg viewBox="0 0 60 110">
            <ellipse cx="19" cy="24" rx="12" ry="15" fill="#d64545" />
            <path d="M19 39l3 5h-6z" fill="#b93636" />
            <path d="M19 44c5 11-5 18 0 34" stroke="#9b7a4a" strokeWidth="1.6" fill="none" />
            <ellipse cx="41" cy="20" rx="11" ry="14" fill="#3f7fbf" />
            <path d="M41 34l3 5h-6z" fill="#33689b" />
            <path d="M41 39c-5 11 5 20 0 36" stroke="#9b7a4a" strokeWidth="1.6" fill="none" />
            <ellipse cx="30" cy="60" rx="11" ry="14" fill="#e8c33a" />
            <path d="M30 74l3 5h-6z" fill="#c9a72c" />
            <path d="M30 79c4 9-4 15 0 26" stroke="#9b7a4a" strokeWidth="1.6" fill="none" />
            <ellipse cx="48" cy="58" rx="7.5" ry="9.5" fill="#4c9b63" />
            <path d="M48 67l2.4 4.4h-4.8z" fill="#3d7d50" />
        </svg>
    ),
    // الكعبة سودا بغطا وحزام ذهبي
    hajj: (
        <svg viewBox="0 0 60 110">
            <path d="M30 2v10" stroke="#a9822f" strokeWidth="2" />
            <rect x="12" y="14" width="36" height="52" fill="#1b1b1b" stroke="#4a4a4a" strokeWidth="1.4" />
            <rect x="12" y="24" width="36" height="7" fill="#d9a03a" />
            <rect x="12" y="54" width="36" height="6" fill="#d9a03a" />
            <rect x="26" y="36" width="9" height="16" fill="#d9a03a" />
            <rect x="22" y="66" width="16" height="6" fill="#2f2f2f" />
        </svg>
    ),
    // خروف أبيض
    adha: (
        <svg viewBox="0 0 60 110">
            <path d="M30 2v10" stroke="#a9822f" strokeWidth="2" />
            <ellipse cx="30" cy="40" rx="18" ry="13" fill="#f6f3ec" stroke="#d9d2c4" strokeWidth="1.4" />
            <ellipse cx="30" cy="27" rx="9" ry="8.5" fill="#3a3a3a" />
            <circle cx="27" cy="26" r="1.7" fill="#fff" />
            <circle cx="33" cy="26" r="1.7" fill="#fff" />
            <path d="M22 21c-3-3-7-3-8 .5M38 21c3-3 7-3 8 .5" stroke="#3a3a3a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <rect x="19" y="50" width="5" height="16" rx="2" fill="#3a3a3a" />
            <rect x="36" y="50" width="5" height="16" rx="2" fill="#3a3a3a" />
            <rect x="26" y="52" width="5" height="14" rx="2" fill="#3a3a3a" />
            <rect x="31" y="52" width="5" height="14" rx="2" fill="#3a3a3a" />
        </svg>
    ),
    // شجرة كريسماس خضرا بكور حمرا وصفرا
    christmas: (
        <svg viewBox="0 0 60 110">
            <path d="M30 2v8" stroke="#a9822f" strokeWidth="2" />
            <path d="M30 10l2.6 5.4 5.9.9-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.9z" fill="#f2c94c" />
            <path d="M30 24l13 19H17z" fill="#2f7d4f" />
            <path d="M30 41l16 21H14z" fill="#2b7247" />
            <path d="M30 60l18 24H12z" fill="#256b41" />
            <rect x="26" y="84" width="8" height="12" fill="#7a4a24" />
            <circle cx="24" cy="35" r="3.2" fill="#d64545" />
            <circle cx="37" cy="46" r="3.2" fill="#f2c94c" />
            <circle cx="22" cy="55" r="3.4" fill="#f2c94c" />
            <circle cx="40" cy="62" r="3.4" fill="#d64545" />
            <circle cx="29" cy="72" r="3.4" fill="#d64545" />
            <circle cx="44" cy="76" r="3" fill="#f2c94c" />
            <circle cx="17" cy="72" r="3" fill="#f2c94c" />
        </svg>
    ),
    // شنطة مدرسة حمرا وأقلام ملوّنة
    school: (
        <svg viewBox="0 0 60 110">
            <path d="M30 2v10" stroke="#a9822f" strokeWidth="2" />
            <path d="M24 20v-4a6 6 0 0 1 12 0v4" stroke="#8e2b20" strokeWidth="3" fill="none" />
            <rect x="12" y="20" width="30" height="38" rx="7" fill="#c0392b" />
            <rect x="12" y="36" width="30" height="8" fill="#a5301f" />
            <rect x="22" y="42" width="10" height="8" rx="2" fill="#f2c94c" />
            <path d="M48 22l5 34" stroke="#3f7fbf" strokeWidth="6" strokeLinecap="round" />
            <path d="M46 16l2.5-1 2 7.5-3 .8z" fill="#f2c94c" />
            <path d="M52 58l2 14" stroke="#e8a33d" strokeWidth="6" strokeLinecap="round" />
            <path d="M51 72l1 7 3-6z" fill="#f6f3ec" />
        </svg>
    ),
    // ورد شم النسيم: ورد أحمر وأوراق خضرا
    sham: (
        <svg viewBox="0 0 60 110">
            <path d="M30 2v10" stroke="#a9822f" strokeWidth="2" />
            <path d="M30 22v66" stroke="#2f7d4f" strokeWidth="3" />
            <path d="M30 44c-9 0-13-5-13-10 8 0 13 4 13 10z" fill="#2f7d4f" />
            <path d="M30 58c9 0 13-5 13-10-8 0-13 4-13 10z" fill="#2f7d4f" />
            <circle cx="30" cy="20" r="9" fill="#c0392b" />
            <circle cx="30" cy="20" r="4.4" fill="#e2564a" />
            <circle cx="18" cy="72" r="6.5" fill="#d64545" />
            <circle cx="18" cy="72" r="3" fill="#ef6f60" />
            <circle cx="42" cy="80" r="6" fill="#d64545" />
            <circle cx="42" cy="80" r="2.8" fill="#ef6f60" />
        </svg>
    ),
    // عيد الأم: قلب أحمر ووردة
    mothers: (
        <svg viewBox="0 0 60 110">
            <path d="M30 2v10" stroke="#a9822f" strokeWidth="2" />
            <path d="M22 26c-6-5-10-8-10-12a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-4 7-10 12z" fill="#d64545" transform="translate(8 0) scale(1.15)" />
            <path d="M30 34v50" stroke="#2f7d4f" strokeWidth="3" />
            <path d="M30 58c-9 0-13-5-13-10 8 0 13 4 13 10z" fill="#2f7d4f" />
            <circle cx="30" cy="30" r="7.5" fill="#e2564a" />
            <circle cx="30" cy="30" r="3.4" fill="#f08a7e" />
            <circle cx="20" cy="86" r="5" fill="#d64545" />
        </svg>
    ),
    // عروسة وعريس
    weddings: (
        <svg viewBox="0 0 60 110">
            <path d="M30 2v8" stroke="#a9822f" strokeWidth="2" />
            <circle cx="20" cy="22" r="5.4" fill="#f0c9a6" />
            <path d="M20 28c-4 3-6 6-7 10l-3 30h20l-3-30c-1-4-3-7-7-10z" fill="#f8f6f1" stroke="#ddd8cd" strokeWidth="1.2" />
            <path d="M13 68h14l2 6H11z" fill="#f8f6f1" stroke="#ddd8cd" strokeWidth="1.2" />
            <circle cx="20" cy="15" r="3.4" fill="#f2c94c" />
            <circle cx="42" cy="26" r="5.4" fill="#e3b48f" />
            <path d="M42 32c-4 3-6 6-6 10v8h12v-8c0-4-2-7-6-10z" fill="#2b2b2b" />
            <path d="M36 50h12v18H36z" fill="#2b2b2b" />
            <path d="M40 50h4v8h-4z" fill="#f8f6f1" />
            <path d="M38 68l-2 8M46 68l2 8" stroke="#2b2b2b" strokeWidth="4" strokeLinecap="round" />
            <path d="M31 40h3" stroke="#d64545" strokeWidth="3" strokeLinecap="round" />
        </svg>
    ),
};

// المناسبة بتتقرأ من theme.json (اختيار واحد في اللوحة)؛ وفيه معاينة سريعة بـ ?occasion=ramadan
function OccasionDecor() {
    const theme = useTheme();
    let kind = themeStrOf(theme, 'occasion').toLowerCase();
    try {
        const q = new URLSearchParams(window.location.search).get('occasion');
        if (q) kind = q.toLowerCase();
    } catch {
        /* مش مشكلة */
    }
    const art = OCCASION_ART[kind];
    if (!art) return null;
    return (
        <div className={`store-occ store-occ-${kind}`} aria-hidden="true">
            <span className="store-occ-l">{art}</span>
            <span className="store-occ-r">{art}</span>
        </div>
    );
}

function SeasonLayer() {
    const theme = useTheme();
    const seasonBanner = themeStrOf(theme, 'seasonBanner');
    const seasonDecor = themeStrOf(theme, 'seasonDecor');
    if (!seasonBanner && !seasonDecor) return null;
    return (
        <div className="store-season-top" aria-hidden="true">
            {seasonBanner ? (
                <div className="store-season-bar">
                    <img src={seasonBanner} alt="" />
                </div>
            ) : null}
            {seasonDecor ? (
                <div className="store-season-hang">
                    <img className="store-season-decor store-season-decor-r" src={seasonDecor} alt="" />
                    <img className="store-season-decor store-season-decor-l" src={seasonDecor} alt="" />
                </div>
            ) : null}
        </div>
    );
}
import { bestSellerPool, categories, categoryCoverFor, categoryOrderForDay, firstOfCategoryForDay, aiSearch, homeRowForSection, homeRowsForDay, homeSections, money, orderedCategories, products, searchOrderForDay, store, storeNoonCycleNumber, mapDirectionsUrl, type Category, type Product } from './data';
import { CartProvider, useCart } from './cart';

/* ---------- عنوان ووصف وصورة المشاركة ---------- */

// واتساب وفيسبوك ما بيشغّلوش جافاسكريبت، فالمعاينة بتتقرا من الـ HTML نفسه:
// مع البناء بنولّد نسخة من index.html لكل موديل وكل قسم فيها العنوان والوصف وصورة
// الموديل (scripts/gen-static.mjs). الهوك ده بيحدّث نفس القيم مع التنقّل جوّه الموقع.
const SITE_ORIGIN = 'https://elmostafa-furniture.pages.dev';
const SITE_NAME = 'موبيليات المصطفى';

function usePageMeta({ title, description, image, noindex }: { title: string; description: string; image?: string; noindex?: boolean }) {
    const { pathname } = useLocation();
    useEffect(() => {
        const url = SITE_ORIGIN + pathname;
        document.title = title;
        const setMeta = (key: 'name' | 'property', name: string, content: string) => {
            let el = document.head.querySelector(`meta[${key}="${name}"]`);
            if (!el) {
                el = document.createElement('meta');
                el.setAttribute(key, name);
                document.head.appendChild(el);
            }
            el.setAttribute('content', content);
        };
        setMeta('name', 'description', description);
        setMeta('property', 'og:title', title);
        setMeta('property', 'og:description', description);
        setMeta('property', 'og:url', url);
        if (image) setMeta('property', 'og:image', image.startsWith('http') ? image : SITE_ORIGIN + image);
        let canonical = document.head.querySelector('link[rel="canonical"]');
        if (!canonical) {
            canonical = document.createElement('link');
            canonical.setAttribute('rel', 'canonical');
            document.head.appendChild(canonical);
        }
        canonical.setAttribute('href', url);
        const robots = document.head.querySelector('meta[name="robots"]');
        if (noindex && !robots) {
            const el = document.createElement('meta');
            el.setAttribute('name', 'robots');
            el.setAttribute('content', 'noindex,follow');
            document.head.appendChild(el);
        } else if (!noindex && robots) {
            robots.remove();
        }
    }, [title, description, image, noindex, pathname]);
}

/* ---------- icons ---------- */

const svg = (children: React.ReactNode, size = 22) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

const IconHome = ({ size }: { size?: number }) => svg(<><path d="M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1h-4.7v-6.2H9.2V21H4.5a1 1 0 0 1-1-1z" /></>, size);
const IconGrid = ({ size }: { size?: number }) => svg(<><rect x="3.5" y="3.5" width="7" height="7" rx="1.6" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.6" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.6" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.6" /></>, size);
const IconCart = ({ size }: { size?: number }) => svg(<><path d="M3 4h2.2l2.3 10.4a1.8 1.8 0 0 0 1.8 1.4h7.6a1.8 1.8 0 0 0 1.8-1.4L20.5 8H6.2" /><circle cx="9.5" cy="19.5" r="1.3" /><circle cx="17" cy="19.5" r="1.3" /></>, size);
const IconSearch = ({ size }: { size?: number }) => svg(<><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></>, size);
const IconRuler = ({ size }: { size?: number }) => svg(<><rect x="2.5" y="8" width="19" height="8" rx="1.6" /><path d="M7 8v3.2M11 8v4.4M15 8v3.2M19 8v4.4" /></>, size);
const IconHeart = ({ size }: { size?: number }) => svg(<path d="M12 20.2s-7.2-4.6-7.2-9.6A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.2 3.2c0 5-7.2 9.6-7.2 9.6z" />, size);
const IconMenu = ({ size }: { size?: number }) => svg(<><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></>, size);
const IconClose = ({ size }: { size?: number }) => svg(<><path d="M6 6l12 12" /><path d="M18 6 6 18" /></>, size);
const IconPin = ({ size }: { size?: number }) => svg(<><path d="M12 21s6.5-5.4 6.5-10.2A6.5 6.5 0 0 0 5.5 10.8C5.5 15.6 12 21 12 21z" /><circle cx="12" cy="10.5" r="2.3" /></>, size);
const IconClock = ({ size }: { size?: number }) => svg(<><circle cx="12" cy="12" r="8" /><path d="M12 8v4.2l2.6 1.6" /></>, size);
const IconBolt = ({ size }: { size?: number }) => svg(<path d="M13.5 3 5.5 13.2h5l-1 7.8 8-10.2h-5z" />, size);
// شهادة الضمان: درع وعليه علامة صح
const IconShield = ({ size = 18 }: { size?: number }) => svg(<><path d="M12 3.4 5.6 6v5.5c0 4.2 2.7 7.2 6.4 8.8 3.7-1.6 6.4-4.6 6.4-8.8V6z" /><path d="m9 12 2.1 2.1 4-4.2" /></>, size);
const IconBag = ({ size }: { size?: number }) => svg(<><path d="M5 8h14l-1 12H6z" /><path d="M9 8V6.2a3 3 0 0 1 6 0V8" /></>, size);
const IconGame = ({ size }: { size?: number }) => svg(<><path d="M7 8.5h10a4.5 4.5 0 0 1 4.4 5.4l-.6 3a3 3 0 0 1-5.2 1.4l-1-1.1a2 2 0 0 0-3 0l-1 1.1a3 3 0 0 1-5.2-1.4l-.6-3A4.5 4.5 0 0 1 7 8.5z" /><path d="M9 12v2.4M7.8 13.2h2.4" /><circle cx="15.6" cy="12.6" r="0.9" /><circle cx="17.6" cy="14.4" r="0.9" /></>, size);
const IconDownload = ({ size }: { size?: number }) => svg(<><path d="M12 4v10.4" /><path d="m8.2 10.8 3.8 3.8 3.8-3.8" /><path d="M5.5 19.5h13" /></>, size);
const IconShare = ({ size }: { size?: number }) => svg(<><circle cx="17.6" cy="5.6" r="2.7" /><circle cx="6.4" cy="12" r="2.7" /><circle cx="17.6" cy="18.4" r="2.7" /><path d="M8.8 10.7 15.2 7.1" /><path d="M8.8 13.3 15.2 16.9" /></>, size);
const IconTelegram = ({ size }: { size?: number }) => svg(<><path d="M20.6 4.4 3.6 10.9c-.9.4-.9 1.6.1 1.9l3.8 1.2 1.5 4.5c.3.9 1.4 1 1.9.3l2.1-2.5 3.9 2.8c.8.6 1.9.1 2.1-.8l2.4-12.4c.2-1-.8-1.8-1.8-1.5z" /><path d="m7.5 14 9.7-7.1-7.5 7.7" /></>, size);
const IconX = ({ size }: { size?: number }) => svg(<><path d="M4.6 4.6l14.8 14.8" /><path d="M19.4 4.6 4.6 19.4" /></>, size);
const IconCopy = ({ size }: { size?: number }) => svg(<><rect x="9.2" y="9.2" width="10.8" height="10.8" rx="2.2" /><path d="M14.8 5.4A1.8 1.8 0 0 0 13.2 4H6.2A2.2 2.2 0 0 0 4 6.2v7c0 .8.4 1.4 1.1 1.7" /></>, size);

const IconFacebook = ({ size = 18 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.2-1.5 1.5-1.5h1.6V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.2v2H7.5v3h2.7V21z" /></svg>
);

const IconWhatsApp = ({ size = 18 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2.5a9.4 9.4 0 0 0-8.1 14.14L2.5 21.5l4.98-1.4A9.4 9.4 0 1 0 12.04 2.5m0 1.7a7.7 7.7 0 1 1-3.94 14.32l-.32-.19-2.94.83.84-2.86-.2-.33A7.7 7.7 0 0 1 12.04 4.2m-3.5 3.5c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.68 2.68 4.14 3.66 2.04.82 2.46.66 2.9.62.44-.04 1.42-.58 1.62-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28-.24-.12-1.42-.7-1.64-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.94-1.2-.72-.64-1.2-1.42-1.34-1.66-.14-.24-.02-.38.1-.5.12-.12.26-.3.38-.46.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.18-.44-.36-.44-.5-.44z" /></svg>
);

// ---------- مساعد المتجر (نجمة + AI) ----------
const IconStar = ({ size = 18 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3.2l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16.6 6.7 19.4l1.1-5.9L3.5 9.4l5.9-.8z" />
    </svg>
);

// الاختيارات السريعة: العميل يقدر يكتب أو يدوس على اللي يناسبه.
const AI_CHIPS: { label: string; words: string }[] = [
    { label: 'مطبخ', words: 'مطبخ' },
    { label: 'غرفة نوم', words: 'غرفة نوم' },
    { label: 'صالون', words: 'صالون' },
    { label: 'سفرة', words: 'سفرة' },
    { label: 'ركنة', words: 'ركنة' },
    { label: 'انتريه', words: 'انتريه' },
    { label: 'مكتب', words: 'مكتب' },
    { label: 'بني', words: 'بني' },
    { label: 'أبيض', words: 'ابيض' },
    { label: 'أسود', words: 'اسود' },
    { label: 'كلاسيك', words: 'كلاسيك' },
    { label: 'مودرن', words: 'مودرن' },
];

function AiPanel({ onClose }: { onClose: () => void }) {
    const [q, setQ] = useState('');
    const [asked, setAsked] = useState(false);
    const results = useMemo(() => (asked ? aiSearch(q, 8) : []), [q, asked]);
    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
    }, [onClose]);
    const run = (text: string) => { setQ(text); setAsked(true); };
    return (
        <div className="store-ai-overlay" role="dialog" aria-modal="true" aria-label="مساعد المتجر">
            <div className="store-ai-sheet">
                <div className="store-ai-head">
                    <span className="store-ai-title"><IconStar size={18} /><b>AI</b></span>
                    <button type="button" className="store-ai-x" onClick={onClose} aria-label="إغلاق"><IconClose size={18} /></button>
                </div>
                <form className="store-ai-form" onSubmit={(e) => { e.preventDefault(); run(q); }}>
                    <input value={q} onChange={(e) => { setQ(e.target.value); setAsked(false); }} placeholder="اكتب اللي بتدور عليه: مطبخ بني، ركنة صغيرة..." aria-label="اكتب طلبك" />
                    <button type="submit" className="store-ai-go" aria-label="ابحث"><IconSearch size={18} /></button>
                </form>
                <div className="store-ai-chips">
                    {AI_CHIPS.map((c) => (
                        <button key={c.label} type="button" className="store-ai-chip" onClick={() => run(q.trim() ? `${q.trim()} ${c.words}` : c.words)}>{c.label}</button>
                    ))}
                </div>
                {asked && results.length > 0 && (
                    <div className="store-ai-results">
                        {results.map((p) => (
                            <Link key={p.id} className="store-ai-card" to={`/product/${p.id}`} onClick={onClose}>
                                <img src={p.image} alt={p.name} loading="lazy" />
                                <span className="store-ai-card-name">{p.name}</span>
                                <span className="store-ai-card-code" dir="ltr">{String(p.id).toUpperCase().replace(/-/g, '')}</span>
                            </Link>
                        ))}
                    </div>
                )}
                {asked && results.length === 0 && (
                    <div className="store-ai-empty">
                        <p>مفيش حاجة قريبة من طلبك دلوقتي.</p>
                        <a className="store-btn store-btn-gold" href={store.whatsappLink} target="_blank" rel="noopener noreferrer">
                            <IconWhatsApp size={16} /> كلمنا على واتساب
                        </a>
                    </div>
                )}
            </div>
        </div>
    );
}

/* ---------- shell ---------- */

/* ---------- التثبيت على الشاشة الرئيسية ---------- */

// كروم بيبعت beforeinstallprompt لما المتجر يبقى جاهز للتثبيت، والحدث ده
// بيتستعمل مرة واحدة بس. الحدث بيوصل بدري فيتمسك في main.tsx، والزرار هنا
// بيقراه. الزرار مش بيظهر لو المتجر متثبت خلاص، ولا لو المتصفح مش بيبعت
// الحدث أصلًا (سفاري على آيفون)، فالهيدر بيفضل زي ما هو.
function useInstallPrompt() {
    const slot = window as any;
    const [deferred, setDeferred] = useState<any>(() => slot.__INSTALL_PROMPT__ || null);
    const [installed, setInstalled] = useState(() => {
        if (typeof window === 'undefined') return false;
        const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true;
        return !!standalone;
    });

    useEffect(() => {
        const sync = () => setDeferred(slot.__INSTALL_PROMPT__ || null);
        const onInstalled = () => {
            setInstalled(true);
            setDeferred(null);
        };
        window.addEventListener('store-install-ready', sync);
        window.addEventListener('appinstalled', onInstalled);
        sync();
        return () => {
            window.removeEventListener('store-install-ready', sync);
            window.removeEventListener('appinstalled', onInstalled);
        };
    }, []);

    const open = async () => {
        const ev = deferred;
        if (!ev) return;
        slot.__INSTALL_PROMPT__ = null;
        setDeferred(null);
        try {
            await ev.prompt();
            await ev.userChoice;
        } catch {
            /* العميل قفل نافذة التثبيت */
        }
    };

    // الزرار بيفضل ظاهر حتى لو المتصفح مابعتش beforeinstallprompt (سفاري، أو
    // متصفح جوه تطبيق). ساعتها بيفتح خطوات التثبيت اليدوية بدل ما يختفي.
    const openFallback = () => {
        try { window.dispatchEvent(new Event('store-install-steps')); } catch { /* مش متاح */ }
    };

    return { ready: !!deferred && !installed, fallback: !installed, open, openFallback };
}

/* ---------- شريط التثبيت ---------- */

// الزرار الصغير اللي في الهيدر مش كفاية لوحده: كروم مش بيبعت
// beforeinstallprompt غير لما العميل يفضل شوية على الصفحة ويكون دوس فيها،
// فأول زيارة الزرار مش بيظهر خالص والعميل بيتلخبط. الشريط ده بيبان فورًا
// تحت الهيدر على الموبايل، وفيه زرار واحد. لو نافذة التثبيت جاهزة بيفتحها،
// ولو مش جاهزة بيعرض خطوتين على المتصفح نفسه بدل ما الزرار يفضل ساكت.
// الإغلاق بيتحفظ في الجهاز، فمش بيرجع تاني لنفس العميل.
const INSTALL_HIDE_KEY = 'store-install-hidden';

function isStandaloneApp() {
    if (typeof window === 'undefined') return false;
    return !!window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true;
}

function isIOSDevice() {
    const ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && (navigator as any).maxTouchPoints > 1);
}

function InstallStrip() {
    const slot = window as any;
    // تنظيف علامة الإخفاء القديمة (كانت بتخلي الشريط ما يظهرش تاني للأبد).
    useEffect(() => {
        try { localStorage.removeItem(INSTALL_HIDE_KEY); } catch { /* التخزين مقفول */ }
    }, []);
    const [deferred, setDeferred] = useState<any>(() => slot.__INSTALL_PROMPT__ || null);
    // الشريط بيظهر في كل زيارة من الأول (مفيش إخفاء دائم متسجّل في المتصفح)،
    // ويختفي لوحده بعد ٣ ثواني. المتجر المتثبت خلاص بس هو اللي مش بيظهر فيه.
    const [hidden, setHidden] = useState(() => isStandaloneApp());
    const [mobile, setMobile] = useState(() => window.matchMedia?.('(max-width: 900px)').matches ?? true);
    const [steps, setSteps] = useState(false);
    const ios = useRef(isIOSDevice());

    // الإخفاء التلقائي: الشريط بيقعد ٣ ثواني من أول ظهور وبعدين يختفي لوحده بفيد أوت،
    // وعلامة ✕ بتقفله على طول. مفيش أي حاجة بتتسجل في المتصفح، فبيرجع في كل زيارة.
    const barRef = useRef<HTMLDivElement | null>(null);
    const autoTimer = useRef<number | null>(null);
    const [hiding, setHiding] = useState(false);
    const visible = !hidden && mobile;

    const hide = () => {
        setHidden(true);
    };

    useEffect(() => {
        const sync = () => setDeferred(slot.__INSTALL_PROMPT__ || null);
        const onInstalled = () => hide();
        const mq = window.matchMedia?.('(max-width: 900px)');
        const onResize = () => setMobile(!!mq?.matches);
        const onSteps = () => { setHiding(false); setHidden(false); setSteps(true); };
        window.addEventListener('store-install-ready', sync);
        window.addEventListener('appinstalled', onInstalled);
        window.addEventListener('store-install-steps', onSteps);
        mq?.addEventListener?.('change', onResize);
        sync();
        return () => {
            window.removeEventListener('store-install-ready', sync);
            window.removeEventListener('appinstalled', onInstalled);
            window.removeEventListener('store-install-steps', onSteps);
            mq?.removeEventListener?.('change', onResize);
        };
    }, []);

    // لو النافذة وصلت والشريط لسه مفتوح، بنرجع للزرار المباشر ونشيل الخطوتين.
    useEffect(() => {
        if (deferred) setSteps(false);
    }, [deferred]);

    // العدّاد بيبدأ من أول ظهور. تغيير حالة الخطوتين مش بيعيد تشغيله،
    // لأن الشرط إن الـ٥ ثواني تتحسب من أول ظهور للشريط.
    useEffect(() => {
        if (!visible || hiding) return;
        // ٣ ثواني من أول ظهور وبعدين يختفي. الاستثناء الوحيد: آيفون اللي مفيهوش
        // سهم تثبيت في الهيدر — هناك الشريط بيفضل بخطوتين لحد ما العميل يقفله،
        // عشان ما يبقاش فيه أي طريقة ظاهرة يثبّت بيها.
        autoTimer.current = window.setTimeout(() => {
            if (!deferred && ios.current) return;
            setHiding(true);
        }, 3000);
        return () => {
            if (autoTimer.current) {
                window.clearTimeout(autoTimer.current);
                autoTimer.current = null;
            }
        };
    }, [visible, hiding, deferred]);

    // الفيد أوت: بنقيس ارتفاع الشريط الحقيقي وننزّله لصفر مع الشفافية،
    // عشان اللي تحته يطلع بسلاسة من غير نقلة مفاجئة، وبعدين يتشال من الصفحة.
    useEffect(() => {
        const el = barRef.current;
        if (!el) return;
        if (!hiding) {
            el.style.transition = '';
            el.style.height = '';
            el.style.opacity = '';
            el.style.overflow = '';
            el.style.marginBottom = '';
            el.style.paddingTop = '';
            el.style.paddingBottom = '';
            el.style.borderTopWidth = '';
            el.style.borderBottomWidth = '';
            el.style.pointerEvents = '';
            return;
        }
        const h = el.getBoundingClientRect().height;
        el.style.height = `${h}px`;
        el.style.overflow = 'hidden';
        el.style.pointerEvents = 'none';
        const raf = requestAnimationFrame(() => {
            el.style.transition = 'height 420ms ease, opacity 420ms ease, margin 420ms ease, padding 420ms ease, border-width 420ms ease';
            el.style.height = '0px';
            el.style.opacity = '0';
            el.style.marginBottom = '0px';
            el.style.paddingTop = '0px';
            el.style.paddingBottom = '0px';
            el.style.borderTopWidth = '0px';
            el.style.borderBottomWidth = '0px';
        });
        const done = window.setTimeout(() => setHidden(true), 460);
        return () => {
            cancelAnimationFrame(raf);
            window.clearTimeout(done);
        };
    }, [hiding]);

    const onInstall = async () => {
        const ev = deferred;
        if (!ev) {
            setSteps(true);
            return;
        }
        slot.__INSTALL_PROMPT__ = null;
        setDeferred(null);
        // زرار التثبيت الصغير في الهيدر بيقرا نفس الحدث، فبنبلّغه إن النافذة
        // اتحرقت عشان يختفي هو كمان وما يبقاش زرار ميت.
        window.dispatchEvent(new Event('store-install-ready'));
        // الشريط بيختفي مع فتح نافذة التثبيت على طول، من غير ما نستنى العميل
        // يختار، عشان ما يفضلش واقف ورا النافذة وهو مش عارف يعمل إيه.
        hide();
        try {
            await ev.prompt();
        } catch {
            // النافذة ما اتفتحتش (حدث قديم أو المتصفح رفض): نرجّع الشريط بالخطوتين.
            setHiding(false);
            setHidden(false);
            setSteps(true);
            try {
                localStorage.removeItem(INSTALL_HIDE_KEY);
            } catch {
                /* التخزين ممكن يكون مقفول في المتصفح */
            }
            return;
        }
        try {
            await ev.userChoice;
        } catch {
            /* العميل قفل نافذة التثبيت */
        }
    };

    if (hidden || !mobile) return null;

    return (
        <div className="store-installbar" role="region" aria-label="تثبيت المتجر على الموبايل" ref={barRef}>
            <div className="store-installbar-main">
                <span className="store-installbar-ic"><IconDownload size={17} /></span>
                <span className="store-installbar-txt">ثبّت المتجر على موبايلك</span>
                {!steps && (
                    <button type="button" className="store-installbar-btn" onClick={onInstall}>تثبيت</button>
                )}
                <button type="button" className="store-installbar-x" onClick={() => hide()} aria-label="إغلاق شريط التثبيت">
                    <IconClose size={16} />
                </button>
            </div>
            {steps && (
                <ol className="store-installbar-steps">
                    {ios.current ? (
                        <>
                            <li>دوس على زرار المشاركة تحت في سفاري</li>
                            <li>اختار «إضافة إلى الشاشة الرئيسية»</li>
                        </>
                    ) : (
                        <>
                            <li>دوس على النقط التلاتة فوق على اليمين</li>
                            <li>اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»</li>
                        </>
                    )}
                </ol>
            )}
        </div>
    );
}

const STORE_URL = 'https://elmostafa-furniture.pages.dev/';
const STORE_URL_ENC = encodeURIComponent(STORE_URL);
const SHARE_LINKS = {
    whatsapp: `https://wa.me/?text=${STORE_URL_ENC}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${STORE_URL_ENC}`,
    telegram: `https://t.me/share/url?url=${STORE_URL_ENC}`,
    x: `https://twitter.com/intent/tweet?url=${STORE_URL_ENC}`,
};

function hasNativeShare() {
    return typeof navigator !== 'undefined' && typeof (navigator as Navigator & { share?: unknown }).share === 'function';
}

async function nativeShareStore() {
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    if (typeof nav.share !== 'function') return;
    try {
        await nav.share({ title: store.name, text: store.tagline, url: STORE_URL });
    } catch {
        // المستخدم قفل نافذة المشاركة بنفسه: مفيش حاجة تتعمل
    }
}

function TopBar({ onMenu }: { onMenu: () => void }) {
    const { count } = useCart();
    // اسم البراند جنب اللوجو span في كل الصفحات. الـh1 بقى سطر الهيرو الصغير
    // في الرئيسية، عشان يبقى فيه h1 واحد بس في الصفحة.
    const install = useInstallPrompt();
    const theme = useTheme();
    // زر AI في الهيدر: ظاهر افتراضيًا، ويتخفي لو المدير اختار «مخفي» من المظهر.
    const aiVisible = theme.aiButton !== 'hide';
    const [aiOpen, setAiOpen] = useState(false);
    const [shareOpen, setShareOpen] = useState(false);
    const [copied, setCopied] = useState(false);
    const shareWrap = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!shareOpen) return;
        const onDown = (e: MouseEvent) => {
            if (shareWrap.current && !shareWrap.current.contains(e.target as Node)) setShareOpen(false);
        };
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setShareOpen(false); };
        document.addEventListener('mousedown', onDown);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onDown);
            document.removeEventListener('keydown', onKey);
        };
    }, [shareOpen]);

    const copyStoreLink = async () => {
        try {
            await navigator.clipboard.writeText(STORE_URL);
        } catch {
            const box = document.createElement('textarea');
            box.value = STORE_URL;
            box.style.position = 'fixed';
            box.style.opacity = '0';
            document.body.appendChild(box);
            box.select();
            try { document.execCommand('copy'); } catch { /* المتصفح رافض */ }
            box.remove();
        }
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
    };
    return (
        <header className="store-top">
            <div className="store-brand-row">
                <Link className="store-brand" to="/" aria-label={store.name}>
                    <span className="store-brand-name">{store.name}</span>
                    <img className="store-logo" src={logo} alt="" aria-hidden="true" />
                </Link>
                {(install.ready || install.fallback) && (
                    <button type="button" className="store-install" onClick={() => (install.ready ? install.open() : install.openFallback())}
                        aria-label="تثبيت المتجر على الشاشة" title="تثبيت المتجر">
                        <IconDownload size={15} />
                    </button>
                )}
            </div>
            <div className="store-top-actions">
                <Link className="store-iconbtn store-cartbtn" to="/cart" aria-label={count > 0 ? `السلة، ${count} قطعة` : 'السلة'}>
                    <IconCart size={23} />
                    {count > 0 && <span className="store-cart-count">{count}</span>}
                </Link>
                <div className="store-share" ref={shareWrap}>
                    <button type="button" className="store-iconbtn store-sharebtn" onClick={() => setShareOpen((v) => !v)}
                        aria-label="مشاركة المتجر" title="مشاركة المتجر" aria-haspopup="menu" aria-expanded={shareOpen}>
                        <IconShare size={22} />
                    </button>
                    {shareOpen && (
                        <div className="store-share-menu" role="menu" aria-label="مشاركة المتجر">
                            {hasNativeShare() && (
                                <button type="button" role="menuitem" className="store-share-item" onClick={() => { setShareOpen(false); nativeShareStore(); }}>
                                    <IconShare size={17} /><span>مشاركة من الموبايل</span>
                                </button>
                            )}
                            <a className="store-share-item" role="menuitem" href={SHARE_LINKS.whatsapp} target="_blank" rel="noopener noreferrer" onClick={() => setShareOpen(false)}>
                                <IconWhatsApp size={17} /><span>واتساب</span>
                            </a>
                            <a className="store-share-item store-share-fb" role="menuitem" href={SHARE_LINKS.facebook} target="_blank" rel="noopener noreferrer" onClick={() => setShareOpen(false)}>
                                <IconFacebook size={17} /><span>فيسبوك</span>
                            </a>
                            <a className="store-share-item" role="menuitem" href={SHARE_LINKS.telegram} target="_blank" rel="noopener noreferrer" onClick={() => setShareOpen(false)}>
                                <IconTelegram size={17} /><span>تيليجرام</span>
                            </a>
                            <a className="store-share-item" role="menuitem" href={SHARE_LINKS.x} target="_blank" rel="noopener noreferrer" onClick={() => setShareOpen(false)}>
                                <IconX size={17} /><span>X</span>
                            </a>
                            <button type="button" role="menuitem" className="store-share-item" onClick={copyStoreLink}>
                                <IconCopy size={17} /><span>{copied ? 'اتنسخ اللينك ✓' : 'نسخ اللينك'}</span>
                            </button>
                        </div>
                    )}
                </div>
                {aiVisible && (
                    <button type="button" className="store-iconbtn store-aibtn" onClick={() => setAiOpen(true)} aria-label="AI" title="AI">
                        <IconStar size={20} /><span className="store-aibtn-txt">AI</span>
                    </button>
                )}
                <button type="button" className="store-iconbtn" onClick={onMenu} aria-label="تصفّح">
                    <IconMenu size={24} />
                </button>
            </div>
            {aiOpen && <AiPanel onClose={() => setAiOpen(false)} />}
        </header>
    );
}

function MenuDrawer({ onClose }: { onClose: () => void }) {
    return (
        <div className="store-drawer-wrap">
            <div className="store-scrim" onClick={onClose} aria-hidden="true" />
            <nav className="store-drawer" aria-label="القائمة">
                <div className="store-drawer-head">
                    <span>تصفّح</span>
                    <button type="button" className="store-iconbtn" onClick={onClose} aria-label="إغلاق"><IconClose size={22} /></button>
                    </div>
                <Link className="store-drawer-link" to="/" onClick={onClose}>الرئيسية</Link>
                <Link className="store-drawer-link" to="/categories" onClick={onClose}>الفئات</Link>
                <div className="store-drawer-cats">
                    {orderedCategories.map((cat) => (
                        <Link key={cat.id} className="store-drawer-catlink" to={`/category/${cat.id}`} onClick={onClose}>{cat.name}</Link>
                        ))}
                    </div>
                <Link className="store-drawer-link" to="/search" onClick={onClose}>الأكثر مبيعاً</Link>
                <Link className="store-drawer-link" to="/search" onClick={onClose}>العروض</Link>
                <Link className="store-drawer-link" to="/game" onClick={onClose}>العب معانا</Link>
                <a className="store-drawer-link" href="/lookup/">بحث بالكود</a>
                <a className="store-drawer-link" href="/photo-search/">بحث بالصورة</a>
                <Link className="store-drawer-link" to="/about" onClick={onClose}>عن المتجر</Link>
                <Link className="store-drawer-link" to="/contact" onClick={onClose}>تواصل معنا</Link>
            </nav>
        </div>
    );
}

function TabBar() {
    const { count } = useCart();
    return (
        <nav className="store-tabbar" aria-label="التنقل">
            <NavLink to="/" end className="store-tab"><IconHome size={21} /><span>الرئيسية</span></NavLink>
            <NavLink to="/categories" className="store-tab"><IconGrid size={21} /><span>الفئات</span></NavLink>
            <NavLink to="/cart" className="store-tab">
                <span className="store-tab-icon">
                    <IconCart size={21} />
                    {count > 0 && <span className="store-cart-count store-cart-count-tab">{count}</span>}
                </span>
                <span>السلة</span>
            </NavLink>
            <NavLink to="/search" className="store-tab"><IconSearch size={21} /><span>بحث</span></NavLink>
            {/* أداة المقاسات صفحة ثابتة لوحدها في /size/، فبنروح لها بتحميل صفحة كامل
                بدل تنقّل جوه الواجهة (كانت بتقع على صفحة «مش موجودة»). */}
            <a href="/size/" className="store-tab"><IconRuler size={21} /><span>مقاسك</span></a>
        </nav>
    );
}

function CtaBand() {
    return (
        <section className="store-cta">
            <p className="store-cta-line">لو نفسك في اي تصميم ارسل الصوره وهننفذها بكل تفاصيلها</p>
            <a className="store-cta-btn" href={store.whatsappLink} target="_blank" rel="noopener noreferrer">
                <IconWhatsApp size={19} /> واتساب
            </a>
        </section>
    );
}

function QrBand() {
    return (
        <section className="store-qr" aria-label="افتح المتجر على الموبايل">
            <p className="store-qr-line">لو فاتح من اللابتوب… اعمل اسكان من موبايلك</p>
            <div className="store-qr-row">
                <svg className="store-qr-arrow" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
                    <path d="M13 14c0 24 13 38 31 38" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
                    <path d="M36 45.5 53 52 36 58.5Z" fill="currentColor" />
                </svg>
                <div className="store-qr-plate">
                    <img src="/photos/qr-store-home.svg" alt="كود QR لفتح المتجر" width={176} height={176} loading="lazy" />
                </div>
            </div>
        </section>
    );
}

// زرار الشكاوى والإقتراحات: نفس رقم واتساب المتجر اللي بيستخدمه زرار الطلب،
// ورسالة مبدئية العميل بيكمّل عليها شكوته.
const feedbackHref = `https://wa.me/${store.whatsapp}?text=${encodeURIComponent('السلام عليكم، عندي شكوى أو اقتراح بخصوص موبيليات المصطفى:')}`;

// زرار «قيّم الموقع»: خمس وشوش، والتقييم بيتبعت في الخلفية من نفس الصفحة (Static Forms)
// على إيميل المتجر. مفيش بيانات شخصية، ومفيش خروج من الصفحة.
const RATING_FACES = [
    { face: '🙂', label: 'عادي' },
    { face: '😊', label: 'مبسوط' },
    { face: '😍', label: 'حبيته جدًا' },
];
const RATING_ENDPOINT = 'https://api.staticforms.dev/submit';
const RATING_KEY = 'sf_0469a4d84f36621c6c6f7571';
// تقييم الزائر بيتحفظ على جهازه: يقيّم مرة واحدة بس، وبعد كده بنعرضله تقييمه بدل ما نطلبه تاني.
const RATING_STORE_KEY = 'mostafa_site_rating_v1';

function SiteRating() {
    const [open, setOpen] = useState(false);
    const [mine, setMine] = useState<{ face: string; label: string } | null>(null);
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(RATING_STORE_KEY);
            if (!raw) return;
            const saved = JSON.parse(raw) as { face?: string; label?: string };
            if (saved && saved.face) setMine({ face: saved.face, label: saved.label || '' });
        } catch {
            /* التخزين مقفول */
        }
    }, []);
    const send = async (face: string, label: string) => {
        if (busy || mine) return;
        setBusy(true);
        setMine({ face, label });
        setOpen(false);
        try {
            window.localStorage.setItem(RATING_STORE_KEY, JSON.stringify({ face, label, at: new Date().toISOString() }));
        } catch {
            /* التخزين مقفول */
        }
        try {
            await fetch(RATING_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({
                    apiKey: RATING_KEY,
                    'التقييم': `${face} ${label}`,
                    'الصفحة': location.pathname,
                    'الوقت': new Date().toLocaleString('ar-EG'),
                    _subject: 'تقييم جديد من موقع موبيليات المصطفى',
                }),
            });
        } catch {
            /* لو الشبكة وقعت، الزائر شاف الشكر خلاص ومش بنزعّجه */
        } finally {
            setBusy(false);
        }
    };
    return (
        <div className="store-rating">
            {mine ? (
                <p className="store-rating-thanks">
                    <span className="store-rating-face">{mine.face}</span> تقييمك{mine.label ? `: ${mine.label}` : ''}، شكراً لك
                </p>
            ) : (
                <button type="button" className="store-rating-btn" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
                    قيّم الموقع <span aria-hidden="true">←</span>
                </button>
            )}
            {open && !mine && (
                <div className="store-rating-faces" role="group" aria-label="اختر تقييمك">
                    {RATING_FACES.map((f) => (
                        <button key={f.face} type="button" className="store-rating-face-btn" onClick={() => send(f.face, f.label)} aria-label={`تقييم ${f.face} ${f.label}`}>
                            {f.face}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}


function SiteFooter() {
    return (
        <footer className="store-foot">
            <img className="store-foot-logo" src={logo} alt={store.name} />
            <p className="store-foot-tag">{store.tagline}</p>
            <a className="store-foot-fb" href={store.facebook} target="_blank" rel="noreferrer" aria-label="فيسبوك"><IconFacebook /></a>
            <div className="store-foot-cols">
                <div>
                    <h2 className="store-foot-h">تسوّق</h2>
                    <Link className="store-foot-link" to="/categories">جميع الفئات</Link>
                    {/* /size/ صفحة ثابتة جانب الموقع، فلازم رابط عادي مش Link بتاع الراوتر */}
                    <a className="store-foot-link" href="/size/">مقاسات الغرف</a>
                    </div>
                <div>
                    <h2 className="store-foot-h">تواصل معنا</h2>
                    <p className="store-foot-addr">{store.address}</p>
                    <a className="store-foot-link store-foot-map" href={store.mapPlaceUrl} target="_blank" rel="noopener noreferrer">موقعنا على الخريطة</a>
                    <Link className="store-foot-link" to="/contact">صفحة التواصل والموقع</Link>
                    <Link className="store-foot-link" to="/about">عن الشركة</Link>
                    </div>
            </div>
            <p className="store-foot-copy">{store.copyright}</p>
            <div className="store-foot-actions">
                <a className="store-foot-feedback" href={feedbackHref} target="_blank" rel="noopener noreferrer">الشكاوى والإقتراحات</a>
                <SiteRating />
            </div>
        </footer>
    );
}

function Shell({ children, tabbar = true }: { children: React.ReactNode; tabbar?: boolean }) {
    const [menu, setMenu] = useState(false);
    return (
        <div className="store-page">
            <TopBar onMenu={() => setMenu(true)} />
            <InstallStrip />
            {menu && <MenuDrawer onClose={() => setMenu(false)} />}
            <OccasionDecor />
            <main>{children}</main>
            <CtaBand />
            <SiteFooter />
            {tabbar && <TabBar />}
        </div>
    );
}

/* ---------- شريط رجوع واضح في كل صفحة لعبة ---------- */
function GameBar({ home = false }: { home?: boolean }) {
    return (
        <div className="game-bar">
            {home ? (
                <Link to="/" className="game-bar-back">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
                    رجوع للرئيسية
                </Link>
            ) : (
                <Link to="/experiences" className="game-bar-back">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
                    رجوع للألعاب
                </Link>
            )}
            <Link to={home ? '/experiences' : '/'} className="game-bar-side">{home ? 'العب' : 'الرئيسية'}</Link>
        </div>
    );
}

/* ---------- shared pieces ---------- */

function CategoryCard({ cat }: { cat: Category }) {
    return (
        <Link to={`/category/${cat.id}`} className="store-catrow">
            <img className="store-catrow-img" src={cat.image} alt="" />
            <span className="store-catrow-txt">
                <span className="store-catrow-name">{cat.name}</span>
            </span>
            <span className="store-catrow-go">دخول</span>
        </Link>
    );
}

// مربع القسم زي الصورة اللي بعتتها: صورة كبيرة، واللوجو شفاف عليها، والاسم وتحته خط وفوقه سهم.
// حركة الأقسام وصفوف المنتجات في الرئيسية: بتوقف لما الزائر يلمس/يقف بإيده،
// وبترجع تكمّل لوحدها بعد ٣.٥ ثانية.
function useMotionPause() {
    const [paused, setPaused] = useState(false);
    const timer = useRef<number | null>(null);
    const hold = () => {
        if (timer.current) window.clearTimeout(timer.current);
        setPaused(true);
    };
    const release = () => {
        if (timer.current) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setPaused(false), 3500);
    };
    useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
    return { paused, hold, release };
}

const motionHandlers = (hold: () => void, release: () => void) => ({
    onPointerDown: hold,
    onPointerUp: release,
    onPointerCancel: release,
    onMouseEnter: hold,
    onMouseLeave: release,
    onTouchStart: hold,
    onTouchEnd: release,
    onFocus: hold,
    onBlur: release,
});

// شريط بيتحرك أفقيًا ويلف من أول وجديد. النسخة التانية من نفس المحتوى مخليّة
// اللفة تبقى من غير أي فراغ في الآخر.
// السحب: الشريط بيلف مع الإصبع/الماوس خطوة بخطوة، وأول ما تسيبه بيكمل من نفس المكان.
function MovingStrip({ moving, className, render, count, speed = 18 }: { moving: boolean; className: string; render: (key: string) => React.ReactNode; count: number; speed?: number }) {
    const trackRef = useRef<HTMLDivElement | null>(null);
    const offset = useRef(0);
    const dragging = useRef(false);
    const paused = useRef(false);
    const moved = useRef(0);
    const startX = useRef(0);
    const startOffset = useRef(0);
    const resumeTimer = useRef<number | null>(null);

    const apply = () => {
        const el = trackRef.current;
        if (!el) return;
        const half = el.scrollWidth / 2;
        if (half > 0) {
            while (offset.current >= half) offset.current -= half;
            while (offset.current < 0) offset.current += half;
        }
        el.style.transform = `translateX(${offset.current}px)`;
    };

    useEffect(() => {
        if (!moving) return undefined;
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
        let stopped = false;
        let prev = performance.now();
        let raf = 0;
        const tick = (now: number) => {
            if (stopped) return;
            const dt = Math.min(0.1, (now - prev) / 1000);
            prev = now;
            if (!paused.current && !dragging.current) {
                offset.current += speed * dt;
                apply();
            }
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => { stopped = true; cancelAnimationFrame(raf); };
    }, [moving, speed]);

    useEffect(() => () => { if (resumeTimer.current) window.clearTimeout(resumeTimer.current); }, []);

    const onDown = (e: React.PointerEvent) => {
        if (!moving) return;
        dragging.current = true;
        paused.current = true;
        moved.current = 0;
        startX.current = e.clientX;
        startOffset.current = offset.current;
        if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
        try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* مش مهم */ }
    };
    const onMove = (e: React.PointerEvent) => {
        if (!moving || !dragging.current) return;
        const dx = e.clientX - startX.current;
        moved.current = Math.max(moved.current, Math.abs(dx));
        offset.current = startOffset.current + dx;
        apply();
    };
    const onUp = () => {
        if (!moving) return;
        dragging.current = false;
        if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
        resumeTimer.current = window.setTimeout(() => { paused.current = false; }, 1200);
    };
    const onClickCapture = (e: React.MouseEvent) => {
        if (moved.current > 8) {
            e.preventDefault();
            e.stopPropagation();
            moved.current = 0;
        }
    };

    const group = (suffix: string) => (
        <div className="store-movestrip-group" key={suffix}>
            {Array.from({ length: count }, (_, i) => render(`${suffix}-${i}`))}
        </div>
    );

    if (!moving) return <div className={`${className} is-static`}>{Array.from({ length: count }, (_, i) => render(`a-${i}`))}</div>;

    return (
        <div
            className={`store-movestrip is-moving ${className}`}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onClickCapture={onClickCapture}
            style={{ touchAction: 'pan-y', cursor: 'grab' }}
        >
            <div className="store-movestrip-track" ref={trackRef}>
                {group('a')}
                {group('b')}
            </div>
        </div>
    );
}

function CategoryTile({ cat, image, empty = false }: { cat: Category; image: string; empty?: boolean }) {
    return (
        <Link to={`/category/${cat.id}`} className="store-cattile">
            <span className={`store-cattile-media${empty ? ' store-cattile-media-empty' : ''}`}>
                {empty
                    ? <span className="store-cattile-soon">موديلات قريباً</span>
                    : <img src={image} alt={cat.name} loading="lazy" decoding="async" />}
                <img className="store-cattile-logo" src={logo} alt="" aria-hidden="true" />
            </span>
            <span className="store-cattile-foot">
                <span className="store-cattile-txt">
                    <span className="store-cattile-name">{cat.name}</span>
                </span>
                <span className="store-cattile-arrow" aria-hidden="true">←</span>
            </span>
        </Link>
    );
}

function PhotoGrid({ items, title }: { items: { src: string; href: string; label: string }[]; title: string }) {
    if (items.length === 0) return null;
    return (
        <section className="store-gallery-sec">
            <h2 className="store-gallery-title">{title}</h2>
            <div className="store-gallery">
                {items.map((it) => (
                    <Link key={it.href} to={it.href} className="store-gallery-item">
                        <img src={it.src} alt={it.label} loading="lazy" decoding="async" />
                        <span className="store-gallery-cap">{it.label}</span>
                    </Link>
                ))}
            </div>
        </section>
    );
}

function ProductCard({ product, action = 'اختر الخيارات', badgeSlot = false }: { product: Product; action?: string; badgeSlot?: boolean }) {
    const [saved, setSaved] = useState(false);
    const [added, setAdded] = useState(false);
    // الموديلات اللي ليها فيديو: المعاينة بتشتغل بس لما الكارت يبان في الشاشة،
    // وبنتحمّل وقتها بس (preload=none) عشان الجريد ما يتقلش.
    const mediaRef = useRef<HTMLDivElement | null>(null);
    const [previewOn, setPreviewOn] = useState(false);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const navigate = useNavigate();
    const { add } = useCart();
    useEffect(() => {
        const el = mediaRef.current;
        if (!el || !product.preview) return;
        if (typeof IntersectionObserver === 'undefined') return;
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const io = new IntersectionObserver(
            (entries) => setPreviewOn(entries.some((e) => e.isIntersecting)),
            { threshold: 0.6 }
        );
        io.observe(el);
        return () => io.disconnect();
    }, [product.preview]);
    // بعض المتصفحات ما بتشغّلش الفيديو لوحده لما العنصر بيتضاف بعد التحميل، فبنشغّله بنفسنا.
    useEffect(() => {
        if (!previewOn) return;
        const v = videoRef.current;
        if (!v) return;
        const tryPlay = () => { v.play().catch(() => {}); };
        // preload=none بيمنع تحميل الفيديو لحد ما نطلبه، وبعض المتصفحات بتتجاهل
        // play() لو الميتاداتا لسه ما وصلتش، فبنبدأ التحميل صريح قبل التشغيل.
        v.preload = 'auto';
        if (v.readyState === 0) { try { v.load(); } catch (e) {} }
        tryPlay();
        v.addEventListener('loadedmetadata', tryPlay);
        v.addEventListener('canplay', tryPlay);
        return () => {
            v.removeEventListener('loadedmetadata', tryPlay);
            v.removeEventListener('canplay', tryPlay);
        };
    }, [previewOn]);
    const addToCart = () => {
        add(product.id);
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1400);
    };
    // أي دوسة على الكارت (الصورة أو الاسم أو السعر أو أي حتة فاضية) بتفتح صفحة الموديل،
    // ما عدا الأزرار اللي جوّاه (القلب والواتساب).
    const openCard = (e: React.MouseEvent<HTMLElement>) => {
        const el = e.target as HTMLElement;
        if (el.closest('a, button')) return;
        navigate(`/product/${product.id}`);
    };
    return (
        <article className="store-card" onClick={openCard}>
            <div className="store-card-media" ref={mediaRef}>
                <Link to={`/product/${product.id}`} aria-label={product.name}>
                    <img src={product.image} alt={product.name} loading="lazy" decoding="async" />
                    {product.preview && previewOn ? (
                        <video
                            ref={videoRef}
                            className="store-card-video"
                            src={product.preview}
                            poster={product.image}
                            muted
                            loop
                            playsInline
                            autoPlay
                            preload="none"
                            onLoadedMetadata={(e) => {
                                // المعاينة بتبدأ من لقطة قريبة للموديل بدل أول ثانية (لقطة واسعة للمعرض)
                                const v = e.currentTarget;
                                if (v.duration > 8 && v.currentTime < 1) v.currentTime = 8;
                            }}
                            aria-hidden="true"
                            tabIndex={-1}
                        />
                    ) : null}
                </Link>
                {product.badge && <span className="store-badge store-badge-new">{product.badge}</span>}
                {badgeSlot && <span className="store-badge store-badge-offer" />}
                <button type="button" className="store-heart" aria-pressed={saved} aria-label="إضافة للمفضلة" onClick={() => setSaved((v) => !v)}>
                    <IconHeart size={18} />
                </button>
            </div>
            <div className="store-card-body">
                <h3 className="store-card-name"><Link to={`/product/${product.id}`}>{product.name}</Link></h3>
                {/* وصف قصير تحت اسم كل موديل: بيظهر في الكارت وفي صفحة الموديل */}
                {product.short && <p className="store-card-short">{product.short}</p>}
                {product.priceLabel && <p className="store-card-price store-card-price-range">{product.priceLabel}</p>}
                {product.priceNote && <p className="store-price-note">{product.priceNote}</p>}
                <Link to={`/product/${product.id}`} className="store-btn store-btn-gold">{action}</Link>
                <div className="store-card-actions">
                    <button type="button" className={`store-btn store-btn-add${added ? ' is-added' : ''}`} onClick={addToCart} aria-label="أضف للسلة">
                        <IconBag size={15} /> <span className="store-card-action-txt">{added ? 'اتضافت ✓' : 'أضف للسلة'}</span>
                    </button>
                    <a className="store-wa store-wa-card" href={store.whatsappLink} target="_blank" rel="noopener noreferrer" aria-label="اسأل عن الموديل على واتساب">
                        <IconWhatsApp size={16} /> <span className="store-card-action-txt">واتساب</span>
                    </a>
                    </div>
            </div>
        </article>
    );
}

/* ---------- home ---------- */

// شاشة الموبايل بتتغير معاها أعداد صفوف اليوم (٣ في الصف على الموبايل، ٤ على الديسكتوب).
function useIsMobile() {
    const query = '(max-width: 767px)';
    const [isMobile, setIsMobile] = useState(
        () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(query).matches,
    );
    useEffect(() => {
        if (typeof window === 'undefined' || !window.matchMedia) return undefined;
        const mq = window.matchMedia(query);
        const onChange = () => setIsMobile(mq.matches);
        onChange();
        if (mq.addEventListener) mq.addEventListener('change', onChange);
        else mq.addListener(onChange);
        return () => {
            if (mq.removeEventListener) mq.removeEventListener('change', onChange);
            else mq.removeListener(onChange);
        };
    }, []);
    return isMobile;
}

/* ---------- عرض اليوم ---------- */
// بلوك الخصم في الرئيسية: بيظهر بس لما موديل واحد يكون عليه offerOldPrice و offerNewPrice في products.json.
function OfferBanner({ product }: { product: Product }) {
    const codeMatch = product.name.match(/MOS\s*\d+[A-Z]?/i);
    const code = (codeMatch ? codeMatch[0] : product.id).replace(/\s+/g, '').toUpperCase();
    const name = product.name
        .replace(codeMatch ? codeMatch[0] : '\u0000', '')
        .replace(/\s{2,}/g, ' ')
        .replace(/\s*—\s*$/, '')
        .replace(/^—\s*/, '')
        .trim() || product.name;
    const before = product.offerOldPrice || 0;
    const after = product.offerNewPrice || 0;
    const pct = before > 0 && after > 0 ? Math.round((1 - after / before) * 100) : 0;
    return (
        <section className="store-sec store-sec-focus">
            <div className="store-sec-head">
                <div>
                    <p className="store-eyebrow">اليوم فقط</p>
                    <h2 className="store-sec-title">عرض اليوم · خصم {arabicNum(pct)}٪</h2>
                    <p className="store-sec-sub">العرض لين آخر اليوم، وبعد كده السعر يرجع زي ما كان</p>
                    </div>
            </div>
            <Link to={`/product/${product.id}`} className="store-offer-card">
                <div className="store-offer-media">
                    <img src={product.image} alt={name} loading="lazy" />
                    <span className="store-offer-flag">خصم {arabicNum(pct)}٪</span>
                    </div>
                <div className="store-offer-body">
                    <h3 className="store-offer-name">{name}</h3>
                    <p className="store-offer-code" dir="ltr">{code}</p>
                    <p className="store-offer-prices">
                        <span className="store-offer-old">{arabicNum(money(before))}</span>
                        <span className="store-offer-new">{arabicNum(money(after))}</span>
                    </p>
                    <span className="store-offer-cta">شوف الموديل ←</span>
                    </div>
            </Link>
        </section>
    );
}

/* ---------- تلج خفيف في الشتا: ديسمبر–فبراير بس، جوه الهيرو ---------- */
const WINTER_MONTHS = [11, 0, 1]; // ديسمبر، يناير، فبراير

function WinterSnow() {
    const flakes = useMemo(() => {
        // عدد قليل جدًا ومواضع ثابتة لكل تحميل — عشان مايبقاش فيه حساب كل فريم
        const count = window.matchMedia('(max-width: 640px)').matches ? 7 : 9;
        return Array.from({ length: count }, (_, i) => {
            const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
            return {
                left: (6 + r(1) * 88).toFixed(2),
                size: (3 + r(2) * 2).toFixed(1),
                delay: (-r(3) * 18).toFixed(2),
                duration: (16 + r(4) * 10).toFixed(1),
                drift: (r(5) * 14 - 7).toFixed(1),
                opacity: (0.18 + r(6) * 0.22).toFixed(2),
            };
        });
    }, []);
    const winter = WINTER_MONTHS.includes(new Date().getMonth());
    if (!winter) return null;
    return (
        <span className="store-wintersnow" aria-hidden="true">
            {flakes.map((f, i) => (
                <span
                    key={i}
                    className="store-wintersnow-flake"
                    style={{
                        left: `${f.left}%`,
                        width: `${f.size}px`,
                        height: `${f.size}px`,
                        opacity: Number(f.opacity),
                        animationDelay: `${f.delay}s`,
                        animationDuration: `${f.duration}s`,
                        ['--snow-drift' as any]: `${f.drift}px`,
                    }}
                />
            ))}
        </span>
    );
}

/* ---------- إضاءة النهار: مفيش قرص شمس، إضاءة دافية جاية من الشباك بس ---------- */
/* الإضاءة محصورة في ناحية الشباك (يمين صورة الهيرو) وبتمتد جوه الغرفة شوية وبعدها
   تختفي — مش بتلف على الصفحة كلها ومش بتوصل للناحية الشمال. القوة من الوقت الحقيقي:
   قوية من أول الصبح لحد الضهر، وبعد الضهر بتقل، وبعد الغروب مفيش إضاءة خالص. */
function DayLight() {
    // ?h= / ?t= بيثبّت الساعة للمعاينة بس، من غيرهم الوقت الحقيقي
    const sunAt = () => previewInstant(new Date()) || testInstant(new Date()) || new Date();
    const [arc, setArc] = useState(() => sunArc(sunAt()));
    useEffect(() => {
        // كل دقيقة، مش حركة مستمرة — أرخص على الصفحة ومن غير أي جافاسكريبت تقيل
        const tick = () => setArc(sunArc(sunAt()));
        const id = window.setInterval(tick, 60000);
        window.addEventListener('resize', tick);
        return () => {
            window.clearInterval(id);
            window.removeEventListener('resize', tick);
        };
    }, []);
    const p = arc.progress;
    let strength = 0;
    if (arc.up) {
        if (p < 0.18) strength = 0.88 + (p / 0.18) * 0.12; // أول الصبح قوية جداً
        else if (p <= 0.5) strength = 1; // الضهر
        else if (p < 0.85) strength = 1 - ((p - 0.5) / 0.35) * 0.62; // بعد الضهر بتخفت بالتدريج
        else strength = 0.38 - ((p - 0.85) / 0.15) * 0.2; // آخر النهار: وهج غروب خفيف
    } else if (arc.elevation > -6) {
        // بعد الغروب بشوية (شفق) لسه فيه لمحة خفيفة، وبعدها مفيش إضاءة خالص
        strength = Math.max(0, 0.12 * (1 + arc.elevation / 6));
    }
    return (
        <span
            className="store-daylight"
            aria-hidden="true"
            style={{
                ['--light-x' as any]: `${(94 - p * 14).toFixed(2)}%`,
                opacity: strength.toFixed(4),
            }}
        />
    );
}

function Home() {
    // «الأقسام تتحرك لوحدها» من المظهر: بتتقرا وقت الرسم (مش وقت تحميل الملف)،
    // وأي حاجة غير «ثابتة» معناها إن الشريط بيتحرك.
    const theme = useTheme();
    // كل زرار لوحده: شريط الأقسام من «المظهر»، وكل صف من «أقسام الرئيسية».
    // الحركة بتشتغل بس لو الاختيار «تتحرك»؛ أي حاجة تانية (أو مفيش قيمة) = ثابتة.
    const catsMoving = theme.catsMotion === 'moving';
    usePageMeta({
        title: `${SITE_NAME} | أثاث ومطابخ وانتريهات`,
        description: 'مطابخ، انتريهات، ركنات، غرف نوم، سفرة، وحدات تخزين ومكاتب. اسأل عن أي موديل على واتساب.',
        image: phHero,
    });
    // كل صفوف اليوم بتتحسب مرة واحدة، وبعضها ما بيتكررش فيها موديل.
    // اليوم هنا هو دورة ١٢ الضهر بتوقيت القاهرة: الصفوف بتتقلب الضهر مش نص الليل.
    const homeDay = useMemo(() => storeNoonCycleNumber(), []);
    const rows = useMemo(
        () => homeRowsForDay(homeDay, bestSellerPool, firstOfCategoryForDay(homeDay)),
        [homeDay],
    );
    // لعبة الطريق: قسم في آخر الصفحة الرئيسية، وبتتفتح كمان من لينك المشاركه ?game=road
    const [roadOpen, setRoadOpen] = useState(false);
    useEffect(() => {
        const q = new URLSearchParams(window.location.search);
        if (q.get('game') === 'road') setRoadOpen(true);
        if (q.get('to') !== 'road') return undefined;
        // بنستنى صفحة التنقل تخلص تصفير السكرول، وبعدين ننزل بهدوء لحد قسم اللعبة التانية
        const id = window.setTimeout(() => {
            const el = document.querySelector('.store-road-sec');
            el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 1300);
        return () => window.clearTimeout(id);
    }, []);
    // موديل عليه عرض اليوم (سعر قبل وبعد) — لو مفيش، القسم بيبقى صف منتجات عادي
    const offerProduct = useMemo(
        () => products.find((p) => typeof p.offerOldPrice === 'number' && typeof p.offerNewPrice === 'number'),
        [],
    );
    // أقسام الرئيسية بتيجي من اللوحة (docs/home-sections.json): العنوان والنوع والعدد والترتيب.
    // كل نوع بياخد منتجاته من نفس التوزيع اليومي القديم، فاختيار المنتجات نفسه ما اتغيرش.
    const newestProducts = useMemo(
        () => [...products].sort((a, b) => Number(String(b.id).replace(/\D/g, '')) - Number(String(a.id).replace(/\D/g, ''))),
        [],
    );
    const homeSectionRows = useMemo(
        () => homeSections
            .filter((sec) => sec.visible)
            .map((sec) => {
                const pool =
                    sec.type === 'offer' ? rows.offer
                        : sec.type === 'best' ? rows.best
                            : sec.type === 'new' ? newestProducts
                                : rows.featured;
                // «أنا أختار»: الصف بياخد أكوادها (وبيتغير بينها كل يوم أو يثبت)، والتلقائي بيكمّل لو ناقص.
                return { ...sec, items: homeRowForSection(sec, homeDay, pool) };
            })
            .filter((sec) => sec.items.length > 0),
        [rows, newestProducts, homeDay],
    );
    // ترتيب الصفوف بقى زي ما هي مرتبة في اللوحة (أرقام الترتيب) — من غير أي صف مثبّت.
    const orderedSections = homeSectionRows;
    const renderHomeSection = (sec: typeof homeSectionRows[number]) => {
        const eyebrow = sec.type === 'offer' ? 'اليوم فقط'
            : sec.type === 'best' ? 'مختارات العملاء'
                : sec.type === 'new' ? 'وصل حديثًا'
                    : 'مختارات';
        const sub = sec.type === 'offer' ? 'مختارين لليوم، وبكرة غيرهم'
            : sec.type === 'new' ? 'آخر اللي وصل المعرض'
                : sec.type === 'featured' ? `${arabicNum(sec.items.length)} موديلات مختارة، بتتغير كل يوم`
                    : '';
        const grid = sec.type === 'offer' ? 'store-grid store-offer-grid'
            : sec.type === 'best' ? 'store-grid store-best-grid'
                : 'store-grid store-featured-grid';
        const showAll = sec.type === 'featured' || sec.type === 'new';
        if (sec.type === 'offer' && offerProduct) return <OfferBanner key={`${sec.type}-${sec.title}`} product={offerProduct} />;
        return (
            <section key={`${sec.type}-${sec.title}`} className="store-sec store-sec-focus">
                <div className="store-sec-head">
                    <div>
                        <p className="store-eyebrow">{eyebrow}</p>
                        <h2 className="store-sec-title">{sec.title}</h2>
                        {sub && <p className="store-sec-sub">{sub}</p>}
                    </div>
                </div>
                {showAll && (
                    <div className="store-sec-tools">
                        <Link className="store-all" to="/search">عرض الكل ←</Link>
                    </div>
                )}
                <MovingStrip
                    moving={sec.motion === 'moving'}
                    className={grid}
                    count={sec.items.length}
                    render={(key) => {
                        const p = sec.items[Number(key.split('-').pop()) % sec.items.length];
                        return <ProductCard key={key} product={p} badgeSlot={sec.type === 'offer'} />;
                    }}
                />
            </section>
        );
    };
    // الألعاب اللي مخفية من اللوحة مش بتظهر في الرئيسية كمان
    const exps = visibleExperiences();
    const showExp = (to: string) => exps.some((e) => e.to === to);
    return (
        <Shell>
            <section className="store-hero">
                <img className="store-hero-img" src={phHero} alt="" aria-hidden="true" />
                <DayLight />
                <div className="store-hero-veil" />
                <WinterSnow />
                {/* مدخل واحد للعب في الرئيسية: اللمبة اللي فوق، وبتودّي على صفحة التجارب */}
                {exps.length > 0 && (
                <Link to="/experiences" className="store-lamp store-lamp-hero" aria-label="تجارب المتجر وألعابه">
                    <span className="store-lamp-cord" aria-hidden="true" />
                    <span className="store-lamp-bulb"><span className="store-lamp-txt">العب</span></span>
                </Link>
                )}
                <div className="store-hero-top">
                    <p className="store-hero-trust">
                        <span>أكثر من ٢٥ عاماً من الخبرة · تأسست عام 2000</span>
                        <span className="store-hero-trust-dot" aria-hidden="true">·</span>
                        <span>أعلى جودة وأفضل سعر</span>
                    </p>
                    <p className="store-hero-line">دقة التفاصيل تعكس مهارة أيدٍ محترفة، لنقدم جودة تُرى وتدوم.</p>
                    </div>
                <OccasionPhrase />
                <div className="store-hero-copy">
                    <h1 className="store-eyebrow">{SITE_NAME}</h1>
                    <h2 className="store-hero-title">بيت هادئ يبدأ بقطعة واحدة</h2>
                    <p className="store-hero-sub">خشب وكتان وألوان ترابية، قطع نختارها لتعيش معك سنوات.</p>
                    <div className="store-hero-actions">
                        <Link to="/categories" className="store-hero-link">تسوق حسب الغرفة <span aria-hidden="true">←</span></Link>
                    </div>
                    </div>
            </section>
            <section className="store-sec store-codeband-sec">
                <div className="store-codeband-row">
                    <div className="store-codeband">
                        <a className="store-codeband-main" href="/lookup/">
                            <span className="store-codeband-icon" aria-hidden="true"><IconSearch size={20} /></span>
                            <span className="store-codeband-txt">
                                <span className="store-codeband-head">
                                    <span className="store-codeband-title">بحث بالكود</span>
                                    <span className="store-codeband-more">أكثر من 3000 موديل</span>
                                </span>
                                <span className="store-codeband-sub">عندك كود موديل؟ اكتبه وتظهر صورته وقسمه على طول</span>
                            </span>
                            <span className="store-codeband-go" aria-hidden="true">←</span>
                        </a>
                        {/* بحث بالصورة: أيقونة كاميرا جنب البحث بالكود، تفتح اختيار (كاميرا/استوديو) */}
                        <button
                            type="button"
                            className="store-codeband-cam"
                            aria-label="دوّر بصورة: كاميرا أو استوديو"
                            title="دوّر بصورة"
                            onClick={() => { const w = window as any; if (w.StorePhotoPick) w.StorePhotoPick.open(); else window.location.href = '/photo-search/'; }}
                        >
                            <span className="store-codeband-cam-ic" aria-hidden="true">
                                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.2a2 2 0 0 0 1.7-.95l.5-.8A1.6 1.6 0 0 1 10.2 3.5h3.6a1.6 1.6 0 0 1 1.3.75l.5.8A2 2 0 0 0 17.3 6h1.2A2.5 2.5 0 0 1 21 8.5v8A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z" /><circle cx="12" cy="12.4" r="3.6" /></svg>
                            </span>
                            <span className="store-codeband-cam-t">بالصورة</span>
                        </button>
                    </div>
                    {showExp('/experiences/factory') && (
                        <Link to="/experiences/factory" className="store-tour-btn">
                            <span className="store-tour-btn-icon" aria-hidden="true"><ExpIcon name="tour" size={18} /></span>
                            <span className="store-tour-btn-txt">جوله في المصنع</span>
                        </Link>
                    )}
                </div>
            </section>

            {/* بروفايل بيتك: أربع أسئلة، وفي الآخر بروفايل للبيت. مدخل واضح في الرئيسية
                تحت «بحث بالكود»، وبيظهر كمان في صفحة التجارب من experiences.json. */}
            {profileOn() && showExp('/experiences/profile') && (
            <section className="store-sec prof-band-sec">
                <Link to="/experiences/profile" className="prof-band">
                    <span className="prof-band-ic" aria-hidden="true"><ExpIcon name="palette" size={20} /></span>
                    <span className="prof-band-txt">
                        <span className="prof-band-head">
                            <span className="prof-band-t">بروفايل بيتك</span>
                            <span className="prof-band-more">٤ أسئلة بس</span>
                        </span>
                        <span className="prof-band-s">قولنا مين في البيت ومقاس أوضتك، ونقولك القطع والخامات اللي تناسبك</span>
                    </span>
                    <span className="prof-band-go" aria-hidden="true">←</span>
                </Link>
            </section>
            )}


            <section className="store-sec">
                <div className="store-sec-head">
                    <div>
                        <p className="store-eyebrow">تصنيفات مختارة</p>
                        <p className="store-sec-sub">اختر من بين مجموعة متنوعة من الفئات</p>
                    </div>
                    </div>
                <div className="store-sec-tools">
                    <Link className="store-all" to="/categories">عرض الكل ←</Link>
                    </div>
                <MovingStrip
                    moving={catsMoving}
                    className="store-cattiles store-catstrip"
                    count={orderedCategories.length}
                    render={(key) => {
                        const cat = orderedCategories[Number(key.split('-').pop()) % orderedCategories.length];
                        return <CategoryTile key={key} cat={cat} image={categoryCoverFor(cat, homeDay)} empty={!products.some((p) => p.categoryId === cat.id)} />;
                    }}
                />
            </section>

            {orderedSections.map((sec) => renderHomeSection(sec))}

            {(showExp('/?game=road') || showExp('/experiences/maze')) && (
            <section className="store-road-sec">
                <p className="store-road-eyebrow">ألعاب المتجر</p>
                <div className="store-road-pair">
                    {showExp('/?game=road') && (
                    <div className="store-road-item">
                        <button type="button" className="store-lamp store-lamp-road" onClick={() => setRoadOpen(true)} aria-label="العب لعبة الطريق">
                            <span className="store-lamp-cord" aria-hidden="true" />
                            <span className="store-lamp-bulb"><span className="store-lamp-txt">العب</span></span>
                        </button>
                        <p className="store-road-cap">وصّل عربية الأثاث من المعرض لبيتك في ١٠ ثواني</p>
                    </div>
                    )}
                    {showExp('/experiences/maze') && (
                    <div className="store-road-item">
                        <Link to="/experiences/maze" className="store-lamp store-lamp-road" aria-label="العب لعبة المتاهة">
                            <span className="store-lamp-cord" aria-hidden="true" />
                            <span className="store-lamp-bulb"><span className="store-lamp-txt">العب</span></span>
                        </Link>
                        <p className="store-road-cap">متاهة خمس مراحل، اختار المدخل الصح واوصل للقطعة</p>
                    </div>
                    )}
                </div>
            </section>
            )}
            {roadOpen && showExp('/?game=road') && <RoadGame onClose={() => setRoadOpen(false)} />}
            <QrBand />
        </Shell>
    );
}

/* ---------- categories ---------- */

function Categories() {
    usePageMeta({
        title: `الأقسام | ${SITE_NAME}`,
        description: 'كل أقسام موبيليات المصطفى: مطابخ، سفرة، نوم، نوم أطفال، ركنات، انتريهات، صالون، وحدات تخزين، مكتب وديكورات خشبية.',
        image: phHero,
    });
    const [q, setQ] = useState('');
    const list = useMemo(() => orderedCategories.filter((c) => c.name.includes(q.trim())), [q]);
    return (
        <Shell>
            <nav className="store-crumb" aria-label="مسار"><Link to="/">الرئيسية</Link><span>‹</span><span>الأقسام</span></nav>
            <h1 className="store-title">تصفّح الأقسام</h1>
            <p className="store-lead">اختار قسم لتصفّح المنتجات المتوفرة فيه.</p>
            <label className="store-search">
                <IconSearch size={18} />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث في الأقسام..." aria-label="ابحث في الأقسام" />
            </label>
            <p className="store-count">{list.length} قسم متاح</p>
            <div className="store-catrows">
                {list.map((cat) => <CategoryCard key={cat.id} cat={cat} />)}
            </div>
        </Shell>
    );
}

/* ---------- one category ---------- */

function CategoryPage({ cat }: { cat: Category }) {
    const items = products.filter((p) => p.categoryId === cat.id);
    // ترتيب القسم: افتراضي «ترتيب اليوم» — خلط ثابت بدورة ١٢ الضهر بتوقيت القاهرة
    // (بيتغير الضهر مش نص الليل)، و«الأحدث» ترتيب حقيقي من الأحدث للأقدم.
    usePageMeta({
        title: `${cat.name} | ${SITE_NAME}`,
        description: `${items.length} موديل ${cat.name} في ${SITE_NAME}. اتفرج على الصور، واطلب أو استفسر عن أي موديل على واتساب.`,
        image: items[0]?.image || phHero,
    });
    const [sort, setSort] = useState('day');
    const day = storeNoonCycleNumber();
    const ordered = useMemo(
        () => (sort === 'newest' ? [...items].reverse() : categoryOrderForDay(items, day)),
        [items, sort, day],
    );
    return (
        <Shell>
            <nav className="store-crumb" aria-label="مسار">
                <Link to="/">الرئيسية</Link><span>‹</span><Link to="/categories">الفئات</Link><span>‹</span><span>{cat.name}</span>
            </nav>
            <h1 className="store-title">{cat.name}</h1>
            <p className="store-count">أكثر من 2000 تصميم</p>
            <select className="store-select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="ترتيب">
                <option value="day">ترتيب اليوم</option>
                <option value="newest">الأحدث</option>
            </select>
            {items.length > 0 ? (
                <div className="store-grid">{ordered.map((p) => <ProductCard key={p.id} product={p} />)}</div>
            ) : (
                <div className="store-empty">
                    <span className="store-empty-icon"><IconClock size={26} /></span>
                    <h2 className="store-empty-title">موديلات {cat.name} لسه بتتجمع</h2>
                    <p className="store-empty-text">أول ما الموديلات توصل هنعرضها هنا. لو محتاج مقاس أو تفصيلة، كلمنا على واتساب وهنرد عليك.</p>
                    <div className="store-empty-actions">
                        <a className="store-btn store-btn-gold" href={store.whatsappLink} target="_blank" rel="noopener noreferrer">
                            <IconWhatsApp size={16} /> كلمنا على واتساب
                        </a>
                        <Link className="store-btn store-btn-ghost" to="/categories">كل الأقسام</Link>
                    </div>
                    </div>
                )}
        </Shell>
    );
}

/* ---------- عارض الصور الكبير: تكبير بإصبعين + سحب بين صور الموديل ---------- */
function PhotoViewer({ shots, index, onIndex, onClose, code }: { shots: string[]; index: number; onIndex: (i: number) => void; onClose: () => void; code: string }) {
    const [scale, setScale] = useState(1);
    const [pos, setPos] = useState({ x: 0, y: 0 });
    const pts = useRef(new Map<number, { x: number; y: number }>());
    const start = useRef<{ x: number; y: number; px: number; py: number; scale: number; dist: number } | null>(null);

    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowLeft' && index < shots.length - 1) onIndex(index + 1);
            if (e.key === 'ArrowRight' && index > 0) onIndex(index - 1);
        };
        window.addEventListener('keydown', onKey);
        return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
    }, [index, shots.length, onClose, onIndex]);

    useEffect(() => { setScale(1); setPos({ x: 0, y: 0 }); }, [index]);

    const down = (e: React.PointerEvent) => {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pts.current.size === 2) {
            const [a, b] = Array.from(pts.current.values());
            start.current = { x: 0, y: 0, px: 0, py: 0, scale, dist: Math.hypot(a.x - b.x, a.y - b.y) };
        } else {
            start.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y, scale, dist: 0 };
        }
    };
    const move = (e: React.PointerEvent) => {
        if (!pts.current.has(e.pointerId)) return;
        pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const st = start.current;
        if (!st) return;
        if (pts.current.size >= 2 && st.dist > 0) {
            const [a, b] = Array.from(pts.current.values());
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            setScale(Math.min(5, Math.max(1, (st.scale * d) / st.dist)));
        } else if (pts.current.size === 1) {
            setPos({ x: st.px + (e.clientX - st.x), y: st.py + (e.clientY - st.y) });
        }
    };
    const up = (e: React.PointerEvent) => {
        pts.current.delete(e.pointerId);
        if (pts.current.size > 0) return;
        const st = start.current;
        const zoomed = scale > 1.02;
        if (!zoomed && st && Math.abs(pos.x) > 60) {
            if (pos.x < 0 && index < shots.length - 1) onIndex(index + 1);
            else if (pos.x > 0 && index > 0) onIndex(index - 1);
        }
        if (!zoomed) setPos({ x: 0, y: 0 });
        start.current = null;
    };
    const wheel = (e: React.WheelEvent) => {
        if (Math.abs(e.deltaY) < 2) return;
        setScale((v) => Math.min(5, Math.max(1, v - e.deltaY / 400)));
    };
    return (
        <div className="pdp-viewer" role="dialog" aria-modal="true" aria-label="صور الموديل">
            <div className="pdp-viewer-bar">
                <span className="pdp-viewer-count">{index + 1} / {shots.length}</span>
                <div className="pdp-viewer-tools">
                    <button type="button" className="pdp-viewer-dl" aria-label="تحميل الصورة" onClick={() => downloadWatermarked(shots[index], code)}>
                        <IconDownload size={15} /><span>تحميل</span>
                    </button>
                    <button type="button" className="pdp-viewer-close" aria-label="إغلاق" onClick={onClose}>✕</button>
                </div>
            </div>
            <div
                className="pdp-viewer-stage"
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={up}
                onWheel={wheel}
                onDoubleClick={() => setScale((v) => (v > 1.2 ? 1 : 2.6))}
            >
                <img src={shots[index]} alt="" draggable={false} style={{ transform: `translate(${pos.x}px, ${pos.y}px) scale(${scale})` }} />
            </div>
            {shots.length > 1 && (
                <>
                    <button type="button" className="pdp-viewer-nav pdp-viewer-next" aria-label="الصورة التالية" onClick={() => index < shots.length - 1 && onIndex(index + 1)}>‹</button>
                    <button type="button" className="pdp-viewer-nav pdp-viewer-prev" aria-label="الصورة السابقة" onClick={() => index > 0 && onIndex(index - 1)}>›</button>
                    <p className="pdp-viewer-hint">اسحب بين الصور — قرّب بإصبعين أو دوس مرتين</p>
                </>
            )}
        </div>
    );
}

/* ---------- product ---------- */

function ProductPage({ product }: { product: Product }) {
    const [notice, setNotice] = useState('');
    // لوحة معلومات قصيرة بتفتح من لينكات الفوتر (الخصوصية / الشروط / الاسترجاع)
    const [infoPanel, setInfoPanel] = useState<'' | 'privacy' | 'terms' | 'returns'>('');
    const { add } = useCart();
    // الموديل ممكن يكون ليه أكتر من صورة (نفس الموديل من زوايا مختلفة): بنعرضهم كمعرض
    const shots = product.photos && product.photos.length > 1 ? product.photos : [product.image];
    const [shot, setShot] = useState(product.image);
    const [viewer, setViewer] = useState(false);
    // بلوك الفيديو: بننزل عليه ونشغّله لما العميل يدوس على مربع الفيديو في المعرض
    const clipRef = useRef<HTMLElement | null>(null);
    const openClip = () => {
        const box = clipRef.current;
        if (!box) return;
        box.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const v = box.querySelector('video');
        if (v) { v.muted = true; const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); }
    };
    useEffect(() => { setShot(product.image); setViewer(false); }, [product.id, product.image]);
    // اسم اللون اللي تحت الصورة: بيظهر بس لو الموديل متاح بأكتر من لون في المعرض
    const shotLabel = (src: string) => {
        const i = shots.indexOf(src);
        return (i >= 0 && product.photoLabels && product.photoLabels[i]) || '';
    };
    // الكود بيطلع من الاسم عشان يبان لوحده تحت السطر القصير: الاسم فوق، وبعده وصف في سطر، وبعده الكود
    const codeMatch = product.name.match(/MOS\s*\d+[A-Z]?/i);
    const pdpCode = (codeMatch ? codeMatch[0] : product.id).replace(/\s+/g, '').toUpperCase();
    const pdpName = product.name
        .replace(codeMatch ? codeMatch[0] : '\u0000', '')
        .replace(/\s{2,}/g, ' ')
        .replace(/\s*—\s*$/, '')
        .replace(/^—\s*/, '')
        .trim() || product.name;
    // زرار «اطلب الآن» بيفتح واتساب المتجر برسالة جاهزة فيها اسم الموديل وكوده
    const waOrderHref = `https://wa.me/${store.whatsapp}?text=${encodeURIComponent([
        'السلام عليكم، عايز أستفسر عن الموديل ده:',
        `1) ${pdpName} — الكود: ${pdpCode} — الكمية: 1`,
        '',
        `لينك الموديل: ${window.location.origin}/product/${product.id}/`,
        '',
        'عدد الموديلات: 1 — إجمالي القطع: 1',
        'ممكن أعرف المتاح منه وكام السعر وتكلفة التوصيل؟',
    ].join('\n'))}`;
    const [copied, setCopied] = useState(false);
    useEffect(() => {
        if (!copied) return undefined;
        const id = window.setTimeout(() => setCopied(false), 1800);
        return () => window.clearTimeout(id);
    }, [copied]);
    // زرار النسخ بينسخ الكود لوحده، من غير أي كلام أو مسافات
    const copyCode = async () => {
        try {
            await navigator.clipboard.writeText(pdpCode);
        } catch {
            const ta = document.createElement('textarea');
            ta.value = pdpCode;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); } catch { /* المتصفح رافض النسخ */ }
            ta.remove();
        }
        setCopied(true);
    };
    usePageMeta({
        title: `${product.name} | ${SITE_NAME}`,
        description: `${product.pdpShort || product.short} اطلب الموديل أو استفسر عنه على واتساب.`,
        image: product.image,
    });
    const sameCat = products.filter((p) => p.id !== product.id && p.categoryId === product.categoryId);
    const others = [...sameCat, ...products.filter((p) => p.id !== product.id && p.categoryId !== product.categoryId)].slice(0, 6);
    return (
        <Shell tabbar={false}>
            <div className="pdp">
                <div className="pdp-hero">
                    <div
                        className={`pdp-circle${product.fit === 'contain' ? ' pdp-circle-fit' : ''}`}
                        role="button"
                        tabIndex={0}
                        aria-label="تكبير الصورة"
                        onClick={() => setViewer(true)}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setViewer(true); } }}
                    >
                        <img src={shot} alt={product.name} />
                        <button
                            type="button"
                            className="pdp-dl"
                            aria-label={`تحميل صورة ${pdpCode}`}
                            onClick={(e) => { e.stopPropagation(); downloadWatermarked(shot, pdpCode); }}
                        >
                            <IconDownload size={15} /><span>تحميل</span>
                        </button>
                        {product.clip ? <button
                            type="button"
                            className="pdp-video-badge"
                            aria-label="تشغيل فيديو الموديل"
                            onClick={(e) => { e.stopPropagation(); openClip(); }}
                        >▶ فيديو</button> : null}
                        <span className="pdp-zoom-hint">اضغط للتكبير</span>
                    </div>
                </div>
                {viewer && (
                    <PhotoViewer
                        shots={shots}
                        index={Math.max(0, shots.indexOf(shot))}
                        onIndex={(i) => setShot(shots[i])}
                        onClose={() => setViewer(false)}
                        code={pdpCode}
                    />
                )}
                {shotLabel(shot) ? <p className="pdp-color-cap">اللون: {shotLabel(shot)}</p> : null}

                {(shots.length > 1 || product.clip) && <div className="pdp-thumbs" role="tablist" aria-label="صور الموديل">
                    {product.clip ? <button
                        type="button"
                        className="pdp-thumb pdp-thumb-video"
                        onClick={openClip}
                        aria-label="تشغيل فيديو الموديل"
                    >
                        <img src={product.image} alt="" loading="lazy" decoding="async" />
                        <span className="pdp-thumb-play" aria-hidden="true">▶</span>
                        <span className="pdp-thumb-cap">فيديو</span>
                    </button> : null}
                    {shots.map((s, i) => (
                        <button
                            key={s}
                            type="button"
                            role="tab"
                            aria-selected={s === shot}
                            className={`pdp-thumb${s === shot ? ' is-on' : ''}`}
                            onClick={() => setShot(s)}
                        >
                            <img src={s} alt="" loading="lazy" decoding="async" />
                            {product.photoLabels && product.photoLabels[i]
                                ? <span className="pdp-thumb-cap">{product.photoLabels[i]}</span>
                                : null}
                        </button>
                        ))}
                    </div>}

                {product.clip ? <section ref={clipRef} className={`pdp-clip${product.videoItem ? ' pdp-clip-tall' : ''}`}>
                    <p className="pdp-clip-cap">فيديو الغرفة</p>
                    <video
                        src={product.clip}
                        poster={product.image}
                        style={product.clipAspect ? { aspectRatio: product.clipAspect } : undefined}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        aria-label={`فيديو ${product.name}`}
                    />
                    <button
                        type="button"
                        className="pdp-video-dl"
                        onClick={async () => {
                            const withLogo = await loadClipDl();
                            const a = document.createElement('a');
                            a.href = clipDownloadHref(product.clip as string, withLogo);
                            a.download = `${pdpCode}.mp4`;
                            document.body.appendChild(a);
                            a.click();
                            a.remove();
                        }}
                    >
                        <IconDownload size={15} /><span>تحميل الفيديو</span>
                    </button>
                </section> : null}

                <h1 className="pdp-title">{pdpName}</h1>
                <p className="pdp-short">{product.pdpShort || product.short}</p>
                <div className="pdp-code-row">
                    <span className="pdp-code" dir="ltr">{pdpCode}</span>
                    <button
                        type="button"
                        className={`pdp-copy${copied ? ' is-done' : ''}`}
                        onClick={copyCode}
                        aria-label={copied ? 'تم نسخ الكود' : `نسخ كود ${pdpCode}`}
                    >{copied ? 'تم النسخ' : 'نسخ'}</button>
                    </div>
                {product.specs && product.specs.length > 0 && (
                    <div className="pdp-specs">
                        {product.specs.map((group) => (
                            <div className="pdp-specs-group" key={group.title}>
                                <p className="pdp-specs-title">{group.title}</p>
                                <ul className="pdp-specs-list">
                                    {group.items.map((item) => (
                                        <li key={item}>{item}</li>
                                ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                )}
                <section className="pdp-about">
                    <h2 className="pdp-h2">عن المنتج</h2>
                    <p>{product.long}</p>
                </section>

                {/* المطبخ: جملة المقاسات واللون بقت في وصف المنتج، فمش بنكرّرها تحت الكود */}
                {product.categoryId !== '720' && <p className="pdp-color-note">يتم التنفيذ اللون حسب ذوق العميل</p>}
                {product.priceLabel && <p className="pdp-price pdp-price-range">{product.priceLabel}</p>}
                {product.priceNote && <p className="pdp-price-note">{product.priceNote}</p>}

                <section className="pdp-order" id="order">
                    <p className="pdp-order-tag"><IconBolt size={14} /> اطلب الموديل</p>
                    <h2 className="pdp-order-name">{pdpName}</h2>
                    {product.priceLabel && <p className="pdp-order-price pdp-order-price-range">{product.priceLabel}</p>}

                    <a className="pdp-buy" href={waOrderHref} target="_blank" rel="noopener noreferrer">
                        <IconBolt size={18} /> اطلب الآن
                    </a>
                    <button type="button" className="pdp-add" onClick={() => { add(product.id); setNotice(`اتضاف للسلة: ${product.name} — لسه محتاج تبعتلنا الاستفسار من صفحة السلة`); }}>
                        <IconBag size={18} /> أضف للسلة
                    </button>
                    <a className="store-wa store-wa-wide" href={store.whatsappLink} target="_blank" rel="noopener noreferrer">
                        <IconWhatsApp size={18} /> اسأل على واتساب
                    </a>
                    {/* شهادة الضمان: بتفتح الـPDF من على الموقع نفسه، تحت بيانات المنتج وجنب زرار الواتساب */}
                    <a className="pdp-warranty" href="/warranty.pdf" target="_blank" rel="noopener noreferrer">
                        <IconShield size={17} />
                        <span>الضمان</span>
                        <span className="pdp-warranty-note">شهادة ضمان ١٠ سنين على كل قطعة</span>
                    </a>
                    {notice && <p className="pdp-notice">{notice} — <Link to="/cart">افتح السلة</Link></p>}
                </section>

                <PhotoGrid
                    title={product.categoryId === '720' ? 'موديلات مطبخ تانية' : 'موديلات تانية'}
                    items={others.map((p) => ({ src: p.image, href: `/product/${p.id}`, label: p.name }))}
                />

                <div className="pdp-links">
                    <button type="button" className="pdp-link-btn" onClick={() => setInfoPanel('privacy')}>الخصوصية</button>
                    <button type="button" className="pdp-link-btn" onClick={() => setInfoPanel('terms')}>الشروط</button>
                    <button type="button" className="pdp-link-btn" onClick={() => setInfoPanel('returns')}>الاسترجاع</button>
                    <Link to="/contact">تواصل معنا</Link>
                    </div>

                {infoPanel && (
                    <div className="pdp-info-backdrop" role="dialog" aria-modal="true" onClick={() => setInfoPanel('')}>
                        <div className="pdp-info-card" onClick={(e) => e.stopPropagation()}>
                            <button type="button" className="pdp-info-close" aria-label="إغلاق" onClick={() => setInfoPanel('')}>✕</button>
                            <h2 className="pdp-info-title">{infoPanel === 'privacy' ? 'الخصوصية' : infoPanel === 'terms' ? 'الشروط' : 'الاسترجاع'}</h2>
                            <p className="pdp-info-body">{infoPanel === 'privacy' ? 'حقوق النشر محفوظة' : infoPanel === 'terms' ? 'متاح للجميع' : 'بالإتفاق مع الإدارة'}</p>
                        </div>
                    </div>
                )}
            </div>

            <div className="pdp-bar">
                <div>
                    <p className="pdp-bar-name">{pdpName}</p>
                    {product.priceShort && <p className="pdp-bar-price">{product.priceShort}</p>}
                    </div>
                <div className="pdp-bar-actions">
                    <a className="pdp-bar-wa" href={store.whatsappLink} target="_blank" rel="noopener noreferrer" aria-label="كلمنا على واتساب">
                        <IconWhatsApp size={20} />
                    </a>
                    <a className="pdp-bar-btn" href={waOrderHref} target="_blank" rel="noopener noreferrer">اطلب الآن</a>
                    </div>
            </div>
        </Shell>
    );
}

/* ---------- search ---------- */

function SearchPage() {
    // البحث بيتخزّن في اللينك (?q=) عشان تقدر تبعته لحد أو ترجع له بعدين.
    const [params, setParams] = useSearchParams();
    const q = params.get('q') ?? '';
    const [cat, setCat] = useState('all');
    const [sort, setSort] = useState('default');
    const setQ = (value: string) => {
        const next = new URLSearchParams(params);
        if (value.trim()) next.set('q', value);
        else next.delete('q');
        setParams(next, { replace: true });
    };
    const needle = q.trim().toLowerCase();
    // ترتيب الصفحة بيتغير لوحده عند ١٢ الضهر بتوقيت القاهرة (نفس الترتيب لكل الزوار طول الدورة)،
    // عشان الزائر ما يحسش بملل، وما يحصلش تغيير في المتجر بالليل وهي نايمة.
    const day = storeNoonCycleNumber();
    const filtered = products.filter((p) => (cat === 'all' || p.categoryId === cat)
        && (!needle || p.name.toLowerCase().includes(needle) || p.id.toLowerCase().includes(needle)));
    const list = useMemo(() => searchOrderForDay(filtered, day), [filtered, day]);
    usePageMeta({
        title: `تصفّح المنتجات | ${SITE_NAME}`,
        description: 'ابحث بالاسم أو بكود الموديل في موبيليات المصطفى، أو اتفرج على الأقسام.',
        image: phHero,
    });
    return (
        <Shell>
            <h1 className="store-title">تصفّح المنتجات</h1>
            <p className="store-lead">ابحث بالاسم أو بكود الموديل، واختار القسم.</p>
            <label className="store-search">
                <IconSearch size={18} />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن منتج أو اكتب كود الموديل..." aria-label="ابحث عن منتج" />
            </label>
            <select className="store-select" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="الفئة">
                <option value="all">كل الفئات</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select className="store-select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="الترتيب">
                <option value="default">الترتيب الافتراضي</option>
            </select>
            <p className="store-count">{list.length} منتج</p>
            {list.length > 0
                ? <div className="store-grid">{list.map((p) => <ProductCard key={p.id} product={p} action="أضف للسلة" />)}</div>
                : (
                    <div className="store-empty">
                        <span className="store-empty-icon"><IconSearch size={28} /></span>
                        <h2 className="store-empty-title">مفيش نتائج</h2>
                        <p className="store-empty-text">
                            {needle
                                ? `مفيش موديل بالاسم «${q.trim()}». جرّب تكتب كود الموديل (زي MOS1057) في بحث الكود، أو اتفرج على الأقسام.`
                                : 'مفيش موديلات في القسم ده دلوقتي. اتفرج على الأقسام التانية.'}
                        </p>
                        <div className="store-empty-actions">
                            <a className="store-btn store-btn-gold" href="/lookup/">بحث بالكود</a>
                            <Link className="store-btn store-btn-ghost" to="/categories">كل الأقسام</Link>
                            </div>
                    </div>
                )}
        </Shell>
    );
}

/* ---------- صفحة مش موجودة ---------- */

// أي لينك غلط أو موديل اتشال: رسالة عربي واضحة وطريق رجوع، بدل صفحة فاضية.
// أداة المقاسات بتتبني كصفحة HTML ثابتة في /size/، مش مسار جوه الواجهة.
// لو حد وصل لـ /size بالتنقّل الداخلي، بنحوّله على الصفحة الحقيقية.
function SizeToolRedirect() {
    useEffect(() => {
        window.location.replace('/size/');
    }, []);
    return (
        <div style={{ minHeight: '60svh', display: 'grid', placeItems: 'center', gap: 10, padding: 24, textAlign: 'center' }}>
            <p style={{ margin: 0, opacity: 0.75 }}>بنفتح أداة المقاسات…</p>
            <a href="/size/" style={{ color: 'var(--gold, #d4b87f)' }}>أداة المقاسات</a>
        </div>
    );
}

function NotFoundPage({ product = false }: { product?: boolean }) {
    usePageMeta({
        title: `الصفحة مش موجودة | ${SITE_NAME}`,
        description: 'اللينك ده مش موجود في موبيليات المصطفى. تقدر تتفرج على الأقسام أو تدوّر بكود الموديل.',
        image: phHero,
        noindex: true,
    });
    return (
        <Shell>
            <div className="store-empty">
                <span className="store-empty-icon"><IconSearch size={28} /></span>
                <h2 className="store-empty-title">{product ? 'المنتج ده مش موجود' : 'الصفحة دي مش موجودة'}</h2>
                <p className="store-empty-text">
                    {product
                        ? 'يمكن الكود اتكتب غلط أو الموديل اتشال من المتجر. اكتب الكود في بحث الكود، أو اتفرج على الأقسام.'
                        : 'يمكن اللينك قديم أو فيه غلطة. تقدر ترجع للرئيسية أو تتفرج على الأقسام.'}
                </p>
                <div className="store-empty-actions">
                    <Link className="store-btn store-btn-gold" to="/categories">الأقسام</Link>
                    <a className="store-btn store-btn-ghost" href="/lookup/">بحث بالكود</a>
                    </div>
            </div>
        </Shell>
    );
}

/* ---------- simple pages ---------- */

function EmptyCard({ icon, title, text, a, b }: { icon: React.ReactNode; title: string; text: string; a: [string, string]; b: [string, string] }) {
    return (
        <div className="store-empty">
            <span className="store-empty-icon">{icon}</span>
            <h2 className="store-empty-title">{title}</h2>
            <p className="store-empty-text">{text}</p>
            <div className="store-empty-actions">
                <Link className="store-btn store-btn-gold" to={a[1]}>{a[0]}</Link>
                <Link className="store-btn store-btn-ghost" to={b[1]}>{b[0]}</Link>
            </div>
        </div>
    );
}

function CartPage() {
    const { items, count, setQty, remove, clear, orderLink } = useCart();
    if (items.length === 0) {
        return (
            <Shell>
                <div className="store-head-card">
                    <div>
                        <h1 className="store-head-card-title">سلة المشتريات</h1>
                        <p className="store-head-card-sub">لسه ما ضفتش أي منتج</p>
                    </div>
                    <span className="store-head-card-icon"><IconCart size={20} /></span>
                    </div>
                <EmptyCard
                    icon={<IconCart size={30} />}
                    title="السلة فاضية"
                    text="ضيف الموديلات اللي عجبتك من أي قسم، وبعدها اسأل عنها على واتساب في رسالة واحدة فيها الموديلات والكميات."
                    a={['ابدأ التسوّق', '/']}
                    b={['تصفح الفئات', '/categories']}
                />
            </Shell>
        );
    }
    return (
        <Shell>
            <div className="store-head-card">
                <div>
                    <h1 className="store-head-card-title">سلة المشتريات</h1>
                    <p className="store-head-card-sub">{count} قطعة في {items.length} موديل</p>
                    </div>
                <span className="store-head-card-icon"><IconCart size={20} /></span>
            </div>

            <ul className="cart-list">
                {items.map((it) => (
                    <li key={it.product.id} className="cart-row">
                        <Link to={`/product/${it.product.id}`} className="cart-thumb">
                            <img src={it.product.image} alt={it.product.name} />
                        </Link>
                        <div className="cart-info">
                            <Link to={`/product/${it.product.id}`} className="cart-name">{it.product.name}</Link>
                            <div className="cart-qty">
                                <button type="button" onClick={() => setQty(it.product.id, it.qty - 1)} aria-label={`تقليل كمية ${it.product.name}`}>−</button>
                                <span className="cart-qty-n">{it.qty}</span>
                                <button type="button" onClick={() => setQty(it.product.id, it.qty + 1)} aria-label={`زيادة كمية ${it.product.name}`}>+</button>
                            </div>
                            </div>
                        <button type="button" className="cart-remove" onClick={() => remove(it.product.id)} aria-label={`حذف ${it.product.name} من السلة`}>
                            <IconClose size={16} />
                        </button>
                    </li>
                ))}
            </ul>

            <div className="cart-foot">
                <a className="cart-checkout" href={orderLink()} target="_blank" rel="noopener noreferrer">
                    <IconWhatsApp size={20} /> اسأل عن الطلب على واتساب
                </a>
                <p className="cart-note">
                    انت بتسأل عن الموديلات، مش بتشتري. الزرار بيفتح واتساب برسالة جاهزة فيها الموديلات والكميات وسؤال عن التوصيل، وتقدر تقراها وتعدّلها قبل ما تبعت.
                    <br />
                    مفيش أي حاجة بتوصل للمتجر غير لما تدوس إرسال بنفسك، ومفيش دفع أونلاين.
                </p>
                <div className="cart-foot-links">
                    <Link to="/categories" className="store-btn store-btn-ghost">كمل تسوّق</Link>
                    <button type="button" className="cart-clear" onClick={clear}>فضّي السلة</button>
                    </div>
            </div>
        </Shell>
    );
}

function WishlistPage() {
    return (
        <Shell>
            <div className="store-head-card">
                <div>
                    <h1 className="store-head-card-title">المفضلة</h1>
                    <p className="store-head-card-sub">ابدأ بحفظ منتجاتك المفضلة عشان تلاقيها هنا</p>
                    </div>
                <span className="store-head-card-icon"><IconHeart size={20} /></span>
            </div>
            <EmptyCard
                icon={<IconHeart size={30} />}
                title="مفيش منتجات مفضلة لسه"
                text="دوس على أيقونه القلب على أي منتج عشان يتحفظ في المفضلة، وتلاقيه هنا بسهوله لما تحب تشتريه."
                a={['ابدأ التسوّق', '/']}
                b={['تصفح الفئات', '/categories']}
            />
        </Shell>
    );
}

function ContactPage() {
    const tel = store.whatsapp;
    return (
        <Shell>
            <nav className="store-crumb" aria-label="مسار"><Link to="/">الرئيسية</Link><span>‹</span><span>تواصل معنا</span></nav>
            <h1 className="store-title">تواصل معنا</h1>
            <p className="store-lead">كلم صاحب المصنع على طول على واتساب، أو تعالى لنا في المصنع أو الورشة.</p>

            <div className="store-contact-card">
                <p className="store-contact-label">المصنع</p>
                <p className="store-contact-addr">{store.factoryAddress}</p>
            </div>
            <div className="store-contact-card">
                <p className="store-contact-label">الورشة</p>
                <p className="store-contact-addr">{store.workshopAddress}</p>
            </div>
            <div className="store-contact-card">
                <p className="store-contact-label">تليفون وواتساب</p>
                <p className="store-contact-addr"><a className="store-phone" href={`tel:+${tel}`} dir="ltr">{store.phoneDisplay}</a></p>
            </div>

            <a className="store-wa store-wa-wide" href={store.whatsappLink} target="_blank" rel="noopener noreferrer">
                <IconWhatsApp size={18} /> واتساب: <bdi dir="ltr">{store.phoneDisplay}</bdi>
            </a>

            <a className="store-map-link" href={mapDirectionsUrl} target="_blank" rel="noopener noreferrer" aria-label="موقع المصنع على الخريطة على جوجل ماب">
                <div className="store-map">
                    <img className="store-map-img" src={mapImg} alt="موقع المصنع في المنطقة الصناعية بالمنيا الجديدة على الخريطة" />
                    <span className="store-map-credit">© OpenStreetMap</span>
                </div>
            </a>

            <a className="store-btn store-btn-gold store-wide-btn store-map-btn" href={store.mapPlaceUrl} target="_blank" rel="noopener noreferrer">
                <IconPin size={18} /> موقع الورشة على الخريطة
            </a>

            <a className="store-fb-line" href={store.facebook} target="_blank" rel="noreferrer">
                <IconFacebook size={16} /> صفحتنا على فيسبوك
            </a>
        </Shell>
    );
}

function AboutPage() {
    return (
        <Shell>
            <nav className="store-crumb" aria-label="مسار"><Link to="/">الصفحة الرئيسية</Link><span>‹</span><span>نبذة عنا</span></nav>
            <h1 className="store-title">{store.name}</h1>
            <div className="store-about">
                <p className="store-about-text">موبيليات المصطفى ورشة ومصنع أثاث مصري، بدأ شغلنا سنة 2000، وأكثر من ٢٥ سنة بنصنّع أثاث البيت: مطابخ، انتريهات، ركنات، صالونات، غرف نوم، سفرة، وحدات تخزين ومكاتب.</p>
                <p className="store-about-text">بنشتغل على الخشب بتفاصيل دقيقة وتشطيب نضيف، وبننفّذ حسب الطلب: المقاس واللون والتفصيلة اللي تناسب أوضتك، من غير ما تشتري حاجة جاهزة مش على مقاسك.</p>
                <p className="store-about-text">دقة التفاصيل تعكس مهارة أيدٍ محترفة، لنقدم جودة تُرى وتدوم.</p>
            </div>

            <div className="store-contact-card">
                <p className="store-contact-label">المصنع</p>
                <p className="store-contact-addr">{store.factoryAddress}</p>
            </div>
            <div className="store-contact-card">
                <p className="store-contact-label">الورشة</p>
                <p className="store-contact-addr">{store.workshopAddress}</p>
            </div>

            <a className="store-wa store-wa-wide" href={store.whatsappLink} target="_blank" rel="noopener noreferrer">
                <IconWhatsApp size={18} /> كلمنا على واتساب
            </a>
            <p className="store-lead">كل التفاصيل والمقاسات بنتفق عليها في الواتساب.</p>
        </Shell>
    );
}

/* ---------- لعبة «ذوقك إيه؟» ---------- */
// اللعبة كلها على المتجر نفسه: ٥ أسئلة بصور موديلات حقيقية من products.json،
// وفي الآخر نتيجة (كلاسيك / مودرن / نيو كلاسيك) + ٣ موديلات على نفس الستايل،
// وكارت صورة ينفع يتنزّل ويتنشر على فيسبوك، وزرار مشاركة مباشر.

/* ---------- لعبة المنزل ---------- */

const arabicNum = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

const loadPhoto = (src: string) => new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
});

const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
};

type GameStep = { key: 'corner' | 'bedroom' | 'dining' | 'kitchen'; cat: string; title: string; room: string };
const gameSteps: GameStep[] = [
    { key: 'corner', cat: '724', title: 'اختار ركنه', room: 'الركنه' },
    { key: 'bedroom', cat: '722', title: 'اختار غرفه نوم', room: 'غرفه النوم' },
    { key: 'dining', cat: '721', title: 'اختار سفره', room: 'السفره' },
    { key: 'kitchen', cat: '720', title: 'اختار مطبخ', room: 'المطبخ' },
];
type GameKey = GameStep['key'];
type GamePicks = Partial<Record<GameKey, Product>>;

const GAME_SECONDS = 10;

const balloonColors = ['#d4b87f', '#e0918f', '#8fbfa5', '#8fa3d4', '#e0b070', '#c69ac6', '#7fc0cc'];

const shuffled = <T,>(list: T[]): T[] => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = a[i];
        a[i] = a[j];
        a[j] = t;
    }
    return a;
};

async function buildHouseCard(playerName: string, picks: GamePicks): Promise<string> {
    try { await (document as Document & { fonts?: FontFaceSet }).fonts?.ready; } catch { /* الخط مش جاهز، بنكمل بخط النظام */ }
    const W = 1080;
    const H = 1350;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext('2d');
    if (!ctx) return '';
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#17170f');
    bg.addColorStop(1, '#0c0c0e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(212,184,127,.5)';
    ctx.lineWidth = 6;
    roundRect(ctx, 40, 40, W - 80, H - 80, 34);
    ctx.stroke();

    ctx.fillStyle = '#d4b87f';
    ctx.font = '700 44px Cairo, system-ui, sans-serif';
    ctx.fillText(store.name, W / 2, 148);
    ctx.fillStyle = 'rgba(236,236,238,.6)';
    ctx.font = '400 28px Cairo, system-ui, sans-serif';
    ctx.fillText(store.tagline, W / 2, 196);

    ctx.fillStyle = '#f6efe4';
    ctx.font = '800 62px Cairo, system-ui, sans-serif';
    ctx.fillText(`مبروك المنزل يا ${playerName}`, W / 2, 296);

    const imgs = await Promise.all(gameSteps.map((s) => {
        const p = picks[s.key];
        return p ? loadPhoto(p.image) : Promise.resolve(null);
    }));
    const gw = 400;
    const gh = 300;
    const gap = 32;
    const x0 = (W - (gw * 2 + gap)) / 2;
    const y0 = 380;
    gameSteps.forEach((s, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const bx = x0 + col * (gw + gap);
        const by = y0 + row * (gh + gap + 56);
        ctx.save();
        roundRect(ctx, bx, by, gw, gh, 22);
        ctx.clip();
        const img = imgs[i];
        if (img) {
            const sc = Math.max(gw / img.width, gh / img.height);
            const dw = img.width * sc;
            const dh = img.height * sc;
            ctx.drawImage(img, bx + (gw - dw) / 2, by + (gh - dh) / 2, dw, dh);
        } else {
            ctx.fillStyle = '#1c1c1e';
            ctx.fillRect(bx, by, gw, gh);
        }
        ctx.restore();
        ctx.strokeStyle = 'rgba(212,184,127,.35)';
        ctx.lineWidth = 3;
        roundRect(ctx, bx, by, gw, gh, 22);
        ctx.stroke();
        ctx.fillStyle = 'rgba(236,236,238,.88)';
        ctx.font = '600 24px Cairo, system-ui, sans-serif';
        ctx.fillText(picks[s.key]?.name ?? s.room, bx + gw / 2, by + gh + 34);
    });

    ctx.fillStyle = '#d4b87f';
    ctx.font = '700 32px Cairo, system-ui, sans-serif';
    ctx.fillText(store.facebook.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), W / 2, 1244);
    ctx.fillStyle = 'rgba(236,236,238,.72)';
    ctx.font = '400 26px Cairo, system-ui, sans-serif';
    ctx.fillText('ابني بيتك إنت كمان وابعت اللعبه لصحابك', W / 2, 1296);
    return cv.toDataURL('image/png');
}

function GamePage() {
    const [stage, setStage] = useState<'name' | 'pick' | 'result'>('name');
    const [playerName, setPlayerName] = useState(() => readPlayerName());
    const [step, setStep] = useState(0);
    const [picks, setPicks] = useState<GamePicks>({});
    const [popped, setPopped] = useState<number[]>([]);
    const [card, setCard] = useState('');
    const [copied, setCopied] = useState(false);
    const [timeLeft, setTimeLeft] = useState(GAME_SECONDS);
    const [timeUp, setTimeUp] = useState(false);
    const [inside, setInside] = useState(false);
    const [entering, setEntering] = useState(false);
    const inputRef = useRef<HTMLInputElement | null>(null);
    const audioRef = useRef<AudioContext | null>(null);

    // كل لاعب بيشوف ٦ موديلات عشوائية من كل قسم، مرة واحدة في كل جلسة لعب.
    const pools = useMemo(() => {
        const out: Record<string, Product[]> = {};
        gameSteps.forEach((s) => {
            out[s.key] = shuffled(products.filter((p) => p.categoryId === s.cat)).slice(0, 6);
        });
        return out;
    }, []);

    const total = gameSteps.length;
    const cleanName = playerName.trim();
    const allPopped = popped.length >= balloonColors.length;
    // كل مشاركة بتودّي على صفحة الفيسبوك بتاعة المتجر، عشان المتابعة
    const gameUrl = store.facebook;

    useEffect(() => {
        if (stage === 'name') inputRef.current?.focus();
    }, [stage]);

    useEffect(() => {
        if (stage !== 'result') return;
        let cancelled = false;
        buildHouseCard(cleanName, picks)
            .then((url) => { if (!cancelled) setCard(url); })
            .catch(() => { if (!cancelled) setCard(''); });
        return () => { cancelled = true; };
    }, [stage, cleanName, picks]);

    // صوت بكاء مرح وقت ما الوقت يخلص: تلات نغمات هابطة بفيبراتو، من غير أي ملف صوتي.
    const playCry = () => {
        try {
            const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
            if (!Ctx) return;
            if (!audioRef.current) audioRef.current = new Ctx();
            const ctx = audioRef.current;
            void ctx.resume();
            const t0 = ctx.currentTime + 0.03;
            [0, 0.44, 0.88].forEach((offset, i) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                const lp = ctx.createBiquadFilter();
                const lfo = ctx.createOscillator();
                const lfoGain = ctx.createGain();
                lp.type = 'lowpass';
                lp.frequency.value = 1300;
                osc.type = 'sawtooth';
                const f0 = 430 - i * 55;
                osc.frequency.setValueAtTime(f0, t0 + offset);
                osc.frequency.linearRampToValueAtTime(f0 * 0.52, t0 + offset + 0.4);
                lfo.frequency.value = 7;
                lfoGain.gain.value = 20;
                lfo.connect(lfoGain);
                lfoGain.connect(osc.frequency);
                gain.gain.setValueAtTime(0.0001, t0 + offset);
                gain.gain.exponentialRampToValueAtTime(0.2, t0 + offset + 0.06);
                gain.gain.exponentialRampToValueAtTime(0.0001, t0 + offset + 0.42);
                osc.connect(lp);
                lp.connect(gain);
                gain.connect(ctx.destination);
                osc.start(t0 + offset);
                lfo.start(t0 + offset);
                osc.stop(t0 + offset + 0.44);
                lfo.stop(t0 + offset + 0.44);
            });
        } catch { /* الصوت مش متاح، اللعبه بتكمل عادي */ }
    };

    const audioCtx = () => {
        try {
            const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
            if (!Ctx) return null;
            if (!audioRef.current) audioRef.current = new Ctx();
            void audioRef.current.resume();
            return audioRef.current;
        } catch { return null; }
    };

    const noise = (ctx: AudioContext, dur: number) => {
        const buf = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
        return buf;
    };

    // فرقعة البالون: نويز قصير بينزل في التردد.
    const playPop = () => {
        const ctx = audioCtx();
        if (!ctx) return;
        const t = ctx.currentTime;
        const src = ctx.createBufferSource();
        src.buffer = noise(ctx, 0.09);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2200, t);
        bp.frequency.exponentialRampToValueAtTime(700, t + 0.08);
        bp.Q.value = 1.4;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.4, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
        src.connect(bp);
        bp.connect(g);
        g.connect(ctx.destination);
        src.start(t);
    };

    const playClap = (ctx: AudioContext, at: number) => {
        const src = ctx.createBufferSource();
        src.buffer = noise(ctx, 0.06);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1400;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.18, at);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
        src.connect(hp);
        hp.connect(g);
        g.connect(ctx.destination);
        src.start(at);
    };

    // زغرودة: نغمتين بفيبراتو سريع طالعين ونازلين.
    const playZaghroota = (ctx: AudioContext, at: number) => {
        [0, 0.06].forEach((offset, i) => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            const lfo = ctx.createOscillator();
            const lg = ctx.createGain();
            osc.type = 'triangle';
            const base = 760 + i * 210;
            osc.frequency.setValueAtTime(base, at);
            osc.frequency.linearRampToValueAtTime(base * 1.28, at + 0.22);
            osc.frequency.linearRampToValueAtTime(base * 0.92, at + 1);
            lfo.frequency.value = 21;
            lg.gain.value = 85;
            lfo.connect(lg);
            lg.connect(osc.frequency);
            g.gain.setValueAtTime(0.0001, at);
            g.gain.exponentialRampToValueAtTime(0.075, at + 0.08);
            g.gain.exponentialRampToValueAtTime(0.0001, at + 1.15);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(at + offset);
            lfo.start(at + offset);
            osc.stop(at + 1.2);
            lfo.stop(at + 1.2);
        });
    };

    // دخلة الفرح: أربع نغمات طالعه زي المزيكا.
    const playFanfare = (at?: number) => {
        const ctx = audioCtx();
        if (!ctx) return;
        const t0 = at ?? ctx.currentTime;
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.value = freq;
            const start = t0 + i * 0.11;
            g.gain.setValueAtTime(0.0001, start);
            g.gain.exponentialRampToValueAtTime(0.16, start + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(start);
            osc.stop(start + 0.3);
        });
    };

    const playCheer = () => {
        const ctx = audioCtx();
        if (!ctx) return;
        const t0 = ctx.currentTime + 0.05;
        playFanfare(t0);
        for (let i = 0; i < 14; i += 1) playClap(ctx, t0 + 0.15 + i * 0.06 + Math.random() * 0.03);
        playZaghroota(ctx, t0 + 0.2);
    };

    const popBalloon = (i: number) => {
        if (popped.includes(i)) return;
        playPop();
        const next = [...popped, i];
        setPopped(next);
        if (next.length >= balloonColors.length) window.setTimeout(playCheer, 140);
    };

    const enterHouse = () => {
        if (entering) return;
        setEntering(true);
        playFanfare();
        window.setTimeout(() => setInside(true), 1450);
    };

    // التايمر بيبدأ مع أول خطوه اختيار، وبيمشي على كل خطوات اللعب.
    useEffect(() => {
        if (stage !== 'pick' || timeUp) return undefined;
        const started = Date.now();
        const id = window.setInterval(() => {
            const left = GAME_SECONDS - (Date.now() - started) / 1000;
            setTimeLeft(Math.max(0, left));
            if (left <= 0) {
                window.clearInterval(id);
                setTimeUp(true);
                playCry();
            }
        }, 100);
        return () => window.clearInterval(id);
    }, [stage, timeUp]);

    const retry = () => {
        setStage('pick');
        setStep(0);
        setPicks({});
        setPopped([]);
        setCard('');
        setTimeLeft(GAME_SECONDS);
        setTimeUp(false);
        setInside(false);
        setEntering(false);
    };

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(gameUrl);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2200);
        } catch { /* المتصفح منع النسخ */ }
    };

    const choose = (key: GameKey, p: Product) => {
        setPicks((prev) => ({ ...prev, [key]: p }));
        if (step + 1 >= total) setStage('result');
        else setStep(step + 1);
    };
    const restart = () => {
        setStage('name');
        setStep(0);
        setPicks({});
        setPopped([]);
        setCard('');
        setPlayerName('');
        setTimeLeft(GAME_SECONDS);
        setTimeUp(false);
        setInside(false);
        setEntering(false);
    };

    const shareText = `مبروك المنزل يا ${cleanName}! بنيت بيتي في لعبة موبيليات المصطفى — وتابعنا على الفيسبوك عشان كل يوم ألعاب جديدة: ${gameUrl}`;
    const waShare = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    const fbShare = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(gameUrl)}`;
    const nativeShare = async () => {
        const nav = navigator as Navigator & { share?: (data: { title?: string; text?: string; url?: string }) => Promise<void> };
        if (!nav.share) { await copyLink(); return; }
        try {
            await nav.share({ title: 'لعبة موبيليات المصطفى', text: shareText, url: gameUrl });
        } catch { /* اللاعب قفل نافذة المشاركة */ }
    };

    return (
        <Shell>
            <GameBar />
            <nav className="store-crumb" aria-label="مسار"><Link to="/">الصفحة الرئيسية</Link><span>‹</span><span>العب معانا</span></nav>
            {stage === 'name' && (
                <section className="store-game">
                    <p className="store-eyebrow">لعبة موبيليات المصطفى</p>
                    <h1 className="store-game-h">العب معانا: ذوقك إيه؟</h1>
                    <p className="store-game-sub">اكتب اسمك، واختار ركنه وغرفه نوم وسفره ومطبخ من شغلنا، وهنبني بيتك ونحتفل بيك.</p>
                    <form
                        className="store-game-form"
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (cleanName.length >= 2) { savePlayerName(cleanName); setStage('pick'); }
                        }}
                    >
                        <label className="store-game-lbl" htmlFor="player-name">اسمك</label>
                        <input
                            id="player-name"
                            ref={inputRef}
                            className="store-game-input"
                            value={playerName}
                            onChange={(e) => setPlayerName(e.target.value)}
                            placeholder="اكتب اسمك هنا"
                            maxLength={20}
                            autoComplete="off"
                            enterKeyHint="go"
                        />
                        <button className="store-btn store-btn-gold store-game-go" type="submit" disabled={cleanName.length < 2}>يلا بينا</button>
                    </form>
                    <p className="store-game-stepsline">ركنه · غرفه نوم · سفره · مطبخ</p>
                </section>
                )}
            {stage === 'pick' && (
                <section className="store-game">
                    <div className={`store-timer${timeLeft <= 3 ? ' store-timer-hot' : ''}`} aria-live="polite">
                        <span className="store-timer-num">{arabicNum(Math.ceil(timeLeft))}</span>
                        <span className="store-timer-lbl">ثانيه باقيه</span>
                        <span className="store-timer-bar"><span style={{ width: `${Math.max(0, (timeLeft / GAME_SECONDS) * 100)}%` }} /></span>
                    </div>
                    <div className="store-quiz-top">
                        <p className="store-quiz-step">{`خطوه ${arabicNum(step + 1)} من ${arabicNum(total)}`}</p>
                        <div className="store-quiz-bar"><span style={{ width: `${(step / total) * 100}%` }} /></div>
                    </div>
                    <h1 className="store-game-h">{gameSteps[step].title}</h1>
                    <p className="store-game-sub">دوس على اللي على ذوقك</p>
                    <div className="store-game-grid">
                        {(pools[gameSteps[step].key] ?? []).map((p) => (
                            <button key={p.id} type="button" className="store-game-opt" onClick={() => choose(gameSteps[step].key, p)}>
                                <img src={p.image} alt={p.name} loading="lazy" />
                                <span>{p.name}</span>
                            </button>
                        ))}
                    </div>
                    <div className="store-game-nav">
                        {step > 0 && <button type="button" className="store-quiz-back" onClick={() => setStep(step - 1)}>رجوع للي فات</button>}
                        <button type="button" className="store-quiz-back" onClick={restart}>ابدأ من الأول</button>
                    </div>
                </section>
                )}
            {stage === 'result' && (
                <section className="store-game store-game-result">
                    <p className="store-eyebrow">بيت {cleanName}</p>
                    <h1 className="store-game-h store-game-congrats">مبروك المنزل يا {cleanName}</h1>
                    <p className="store-game-xnote">ماتنساش اللعبة التانية في نهاية الصفحة الرئيسية</p>
                    {!inside ? (
                        <div className={`store-scene${entering ? ' store-scene-in' : ''}`}>
                            <div className="store-sky" aria-hidden="true">
                                <span className="store-sun" />
                                <span className="store-cloud c1" />
                                <span className="store-cloud c2" />
                            </div>
                            <div className="store-camera">
                                <div className="store-facade" aria-hidden="true">
                                    <div className="store-roof" />
                                    <div className="store-wall">
                                        <span className="store-plate">بيت {cleanName}</span>
                                        <span className="store-win w1" />
                                        <span className="store-win w2" />
                                        <span className="store-door" />
                                    </div>
                                </div>
                                <div className="store-yard" aria-hidden="true" />
                                <button
                                    type="button"
                                    className={`store-gate${entering ? ' store-gate-open' : ''}`}
                                    onClick={enterHouse}
                                    aria-label="افتح البوابة وادخل البيت"
                                >
                                    <span className="store-gate-leaf left" aria-hidden="true" />
                                    <span className="store-gate-leaf right" aria-hidden="true" />
                                    <span className="store-gate-lbl">{entering ? 'أهلاً بيك' : 'دوس على البوابة وادخل بيتك'}</span>
                                </button>
                            </div>
                            </div>
                    ) : (
                        <div className="store-inside">
                            <div className="store-party" aria-hidden="true">
                                {Array.from({ length: 20 }).map((_, i) => (
                                    <span key={i} style={{ background: balloonColors[i % balloonColors.length], left: `${3 + i * 4.8}%`, animationDelay: `${(i % 10) * 0.09}s` }} />
                                ))}
                            </div>
                            <p className="store-game-popline">
                                'مبروك عليك بيتك 🎉'
                            </p>
                            <div className="store-house">
                                <div className="store-house-roof" aria-hidden="true" />
                                <div className="store-house-body">
                                    {gameSteps.map((s) => {
                                        const p = picks[s.key];
                                        if (!p) return null;
                                        return (
                                            <Link key={s.key} to={`/product/${p.id}`} className="store-house-room">
                                                <img src={p.image} alt={p.name} loading="lazy" />
                                                <span className="store-house-room-tag">{s.room}</span>
                                                <span className="store-house-room-name">{p.name}</span>
                                            </Link>
                                        );
                                    })}
                                </div>
                            </div>
                            <div className="store-quiz-share">
                                <a className="store-btn store-btn-gold" href={waShare} target="_blank" rel="noopener noreferrer">
                                    <IconWhatsApp size={17} /> ابعت اللعبه على واتساب
                                </a>
                                <button type="button" className="store-btn" onClick={nativeShare}>شارك من موبايلك</button>
                                <a className="store-btn store-btn-fb" href={fbShare} target="_blank" rel="noopener noreferrer">
                                    <IconFacebook size={17} /> شارك على فيسبوك
                                </a>
                                <a className="store-follow" href={store.facebook} target="_blank" rel="noopener noreferrer">
                                    <IconFacebook size={17} /> تابعنا على الفيس كل يوم لعبه جديده
                                </a>
                                {card && (
                                    <a className="store-btn" href={card} download="بيتك-في-موبيليات-المصطفى.png">
                                        <IconDownload size={17} /> نزّل كارت بيتك
                                    </a>
                                    )}
                                <button type="button" className="store-btn" onClick={restart}>العب تاني</button>
                            </div>
                            {card && <img className="store-quiz-card" src={card} alt="كارت بيتك" />}
                            <p className="store-quiz-text">كل مره تلعب فيها بتشوف موديلات مختلفه من شغلنا. اختار على ذوقك، وابعت اللعبه لصحابك يشوفوا هيبنوا بيتهم إزاي.</p>
                            </div>
                    )}
                </section>
                )}
            {timeUp && (
                <div className="store-tears" role="dialog" aria-label="خلص الوقت">
                    <div className="store-tears-drops" aria-hidden="true">
                        {Array.from({ length: 14 }).map((_, i) => (
                            <span
                                key={i}
                                style={{
                                    left: `${3 + i * 7}%`,
                                    animationDelay: `${(i % 7) * 0.16}s`,
                                    animationDuration: `${1.1 + (i % 4) * 0.22}s`,
                                }}
                            />
                        ))}
                    </div>
                    <div className="store-tears-box">
                        <div className="store-tears-face" aria-hidden="true">😭</div>
                        <p className="store-tears-title">خلص الوقت يا {cleanName || 'صاحبي'}!</p>
                        <p className="store-tears-sub">كان عندك ١٠ ثواني تخلص اللعبه كلها. البيت لسه مستنيك، جرب تاني بسرعه.</p>
                        <button type="button" className="store-btn store-btn-gold store-tears-btn" onClick={retry}>حاول تاني</button>
                        <button type="button" className="store-btn store-tears-btn2" onClick={restart}>اغير الاسم</button>
                    </div>
                    </div>
                )}
        </Shell>
    );
}

/* ---------- لعبة الطريق: عربية الأثاث ---------- */

const ROAD_SECONDS = 10;

let roadAudioCtx: AudioContext | null = null;

const roadCtx = () => {
    try {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return null;
        if (!roadAudioCtx) roadAudioCtx = new Ctx();
        void roadAudioCtx.resume();
        return roadAudioCtx;
    } catch { return null; }
};

const roadNoise = (ctx: AudioContext, dur: number) => {
    const buf = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buf;
};

// فرقعة البالون في شاشة الفوز.
const roadPop = () => {
    const ctx = roadCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = roadNoise(ctx, 0.09);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, t);
    bp.frequency.exponentialRampToValueAtTime(700, t + 0.08);
    bp.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.4, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(t);
};

const roadClap = (ctx: AudioContext, at: number) => {
    const src = ctx.createBufferSource();
    src.buffer = roadNoise(ctx, 0.06);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1400;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
    src.connect(hp);
    hp.connect(g);
    g.connect(ctx.destination);
    src.start(at);
};

const roadZaghroota = (ctx: AudioContext, at: number) => {
    [0, 0.06].forEach((offset, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const lfo = ctx.createOscillator();
        const lg = ctx.createGain();
        osc.type = 'triangle';
        const base = 760 + i * 210;
        osc.frequency.setValueAtTime(base, at);
        osc.frequency.linearRampToValueAtTime(base * 1.28, at + 0.22);
        osc.frequency.linearRampToValueAtTime(base * 0.92, at + 1);
        lfo.frequency.value = 21;
        lg.gain.value = 85;
        lfo.connect(lg);
        lg.connect(osc.frequency);
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(0.075, at + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 1.15);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(at + offset);
        lfo.start(at + offset);
        osc.stop(at + 1.2);
        lfo.stop(at + 1.2);
    });
};

const roadFanfare = (at?: number) => {
    const ctx = roadCtx();
    if (!ctx) return;
    const t0 = at ?? ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        const start = t0 + i * 0.11;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.exponentialRampToValueAtTime(0.16, start + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.3);
    });
};

// نفس دخلة الفرح بتاعة لعبة البيت: مزيكا وتصفيق وزغرودة.
const roadCheer = () => {
    const ctx = roadCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.05;
    roadFanfare(t0);
    for (let i = 0; i < 14; i += 1) roadClap(ctx, t0 + 0.15 + i * 0.06 + Math.random() * 0.03);
    roadZaghroota(ctx, t0 + 0.2);
};

// صوت الخبطة في الرصيف: نويز غليظ مع طقة واطية.
const roadCrash = () => {
    const ctx = roadCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = roadNoise(ctx, 0.34);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1800, t);
    lp.frequency.exponentialRampToValueAtTime(220, t + 0.3);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.42, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    src.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    src.start(t);
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.28);
    og.gain.setValueAtTime(0.3, t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    osc.connect(og);
    og.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.32);
};

type RoadPoint = { x: number; y: number; len: number };
type RoadShape = { pts: RoadPoint[]; total: number; roadW: number; truck: number };

// الطريق المتعرّج: بيتولد على مقاس الشاشة، من قدام المعرض (تحت) لحد البيت (فوق).
function buildRoad(w: number, h: number): RoadShape {
    const roadW = Math.max(88, Math.min(w * 0.3, 130));
    const truck = Math.max(36, Math.min(w * 0.14, 54));
    const amp = Math.max(14, Math.min(84, (w - roadW) / 2 - truck * 0.6 - 12));
    const top = 100;
    const bottom = h - 122;
    const n = 120;
    const pts: RoadPoint[] = [];
    let len = 0;
    for (let i = 0; i <= n; i += 1) {
        const t = i / n;
        const y = bottom - (bottom - top) * t;
        // الطرفين مستقيمين: العربية تطلع من المعرض وتدخل البيت من غير لفّة حادة.
        const taper = Math.min(1, t / 0.14, (1 - t) / 0.14);
        const x = w / 2 + amp * Math.sin(t * Math.PI * 3) * taper;
        if (i > 0) {
            const prev = pts[i - 1];
            len += Math.hypot(x - prev.x, y - prev.y);
        }
        pts.push({ x, y, len });
    }
    return { pts, total: len, roadW, truck };
}

function nearestOnRoad(road: RoadShape, x: number, y: number) {
    let best = Infinity;
    let bi = 0;
    for (let i = 0; i < road.pts.length; i += 1) {
        const dx = road.pts[i].x - x;
        const dy = road.pts[i].y - y;
        const d = dx * dx + dy * dy;
        if (d < best) { best = d; bi = i; }
    }
    return { dist: Math.sqrt(best), i: bi, t: road.pts[bi].len / road.total };
}

function RoadTruck({ u }: { u: number }) {
    return (
        <>
            <rect x={-u * 0.5 + 2} y={-u * 0.78 + 3} width={u} height={u * 1.56} rx={u * 0.14} fill="rgba(0,0,0,.2)" />
            <rect x={-u * 0.58} y={-u * 0.62} width={u * 0.1} height={u * 0.26} rx={u * 0.04} fill="#22262a" />
            <rect x={-u * 0.58} y={u * 0.3} width={u * 0.1} height={u * 0.26} rx={u * 0.04} fill="#22262a" />
            <rect x={u * 0.48} y={-u * 0.62} width={u * 0.1} height={u * 0.26} rx={u * 0.04} fill="#22262a" />
            <rect x={u * 0.48} y={u * 0.3} width={u * 0.1} height={u * 0.26} rx={u * 0.04} fill="#22262a" />
            <rect x={-u * 0.5} y={-u * 0.8} width={u} height={u * 1.6} rx={u * 0.14} fill="#3f7d59" />
            <rect x={-u * 0.46} y={-u * 0.76} width={u * 0.92} height={u * 0.44} rx={u * 0.1} fill="#2f6247" />
            <rect x={-u * 0.34} y={-u * 0.72} width={u * 0.68} height={u * 0.16} rx={u * 0.05} fill="#9cc4dd" />
            <rect x={-u * 0.4} y={-u * 0.26} width={u * 0.8} height={u * 0.94} rx={u * 0.06} fill="#efe6d2" />
            <rect x={-u * 0.34} y={-u * 0.2} width={u * 0.32} height={u * 0.66} rx={u * 0.06} fill="#b07a4a" />
            <rect x={-u * 0.34} y={-u * 0.2} width={u * 0.32} height={u * 0.16} rx={u * 0.05} fill="#c68f5c" />
            <rect x={u * 0.04} y={-u * 0.2} width={u * 0.34} height={u * 0.5} rx={u * 0.04} fill="#8a5f3b" />
            <line x1={u * 0.21} y1={-u * 0.18} x2={u * 0.21} y2={u * 0.28} stroke="#efe6d2" strokeWidth={u * 0.03} />
            <circle cx={u * 0.2} cy={u * 0.48} r={u * 0.12} fill="#c9a96a" />
            <rect x={-u * 0.44} y={-u * 0.84} width={u * 0.16} height={u * 0.07} rx={u * 0.03} fill="#ffe9a8" />
            <rect x={u * 0.28} y={-u * 0.84} width={u * 0.16} height={u * 0.07} rx={u * 0.03} fill="#ffe9a8" />
        </>
    );
}

function RoadGame({ onClose }: { onClose: () => void }) {
    const [stage, setStage] = useState<'name' | 'play' | 'win' | 'lose'>('name');
    const [round, setRound] = useState(0);
    const [name, setName] = useState(() => readPlayerName());
    const [reason, setReason] = useState<'hit' | 'time'>('hit');
    const [popped, setPopped] = useState<number[]>([]);
    const [copied, setCopied] = useState(false);
    const [timeLeft, setTimeLeft] = useState(ROAD_SECONDS);
    const [dims, setDims] = useState({ w: 0, h: 0 });
    const wrapRef = useRef<HTMLDivElement | null>(null);
    const truckRef = useRef<SVGGElement | null>(null);
    const barRef = useRef<HTMLSpanElement | null>(null);
    const inputRef = useRef<HTMLInputElement | null>(null);
    const grabRef = useRef<{ px: number; py: number; tx: number; ty: number } | null>(null);
    const posRef = useRef({ x: 0, y: 0 });
    const roadRef = useRef<RoadShape | null>(null);
    const [road, setRoad] = useState<RoadShape | null>(null);
    const doneRef = useRef(false);
    const builtRef = useRef('');

    const cleanName = name.trim();
    // كل مشاركة بتودّي على صفحة الفيسبوك بتاعة المتجر، عشان المتابعة
    const gameUrl = store.facebook;
    const allPopped = popped.length >= balloonColors.length;

    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = prev; };
    }, []);

    useEffect(() => {
        if (stage === 'name') inputRef.current?.focus();
    }, [stage]);

    const paint = (deg: number) => {
        const g = truckRef.current;
        if (!g) return;
        const { x, y } = posRef.current;
        g.setAttribute('transform', `translate(${x} ${y}) rotate(${deg})`);
    };

    const lose = (why: 'hit' | 'time') => {
        if (doneRef.current) return;
        doneRef.current = true;
        grabRef.current = null;
        setReason(why);
        setStage('lose');
        roadCrash();
    };

    const winRound = () => {
        if (doneRef.current) return;
        doneRef.current = true;
        grabRef.current = null;
        setStage('win');
        roadCheer();
    };

    // مقاس مساحة اللعب، عشان الطريق يتولد على مقاس شاشة اللاعب.
    useEffect(() => {
        if (stage !== 'play') return undefined;
        const el = wrapRef.current;
        if (!el) return undefined;
        const measure = () => {
            const r = el.getBoundingClientRect();
            setDims({ w: Math.round(r.width), h: Math.round(r.height) });
        };
        measure();
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        return () => ro.disconnect();
    }, [stage]);

    // بناء الطريق ووضع العربية في أول الطريق مع كل دور جديد.
    useEffect(() => {
        if (stage !== 'play' || !dims.w || !dims.h) return;
        const key = `${dims.w}x${dims.h}#${round}`;
        if (builtRef.current === key) return;
        builtRef.current = key;
        const shape = buildRoad(dims.w, dims.h);
        roadRef.current = shape;
        doneRef.current = false;
        setPopped([]);
        setTimeLeft(ROAD_SECONDS);
        if (barRef.current) barRef.current.style.width = '0%';
        setRoad(shape);
    }, [stage, dims, round]);

    // بعد ما الطريق يترسم: العربية تتحط في أول الطريق.
    useEffect(() => {
        if (!road) return;
        const start = road.pts[0];
        posRef.current = { x: start.x, y: start.y };
        const a = road.pts[0];
        const b = road.pts[3];
        paint((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 90);
    }, [road]);

    useEffect(() => {
        if (stage !== 'play') return undefined;
        const started = Date.now();
        const id = window.setInterval(() => {
            const left = ROAD_SECONDS - (Date.now() - started) / 1000;
            setTimeLeft(Math.max(0, left));
            if (left <= 0) {
                window.clearInterval(id);
                lose('time');
            }
        }, 100);
        return () => window.clearInterval(id);
    }, [stage, round]);

    const popBalloon = (i: number) => {
        if (popped.includes(i)) return;
        roadPop();
        const next = [...popped, i];
        setPopped(next);
        if (next.length >= balloonColors.length) window.setTimeout(roadCheer, 140);
    };

    const retry = () => {
        setPopped([]);
        setReason('hit');
        setTimeLeft(ROAD_SECONDS);
        setRound((r) => r + 1);
        setStage('play');
    };

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(gameUrl);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2200);
        } catch { /* المتصفح منع النسخ */ }
    };

    const shareText = `مبروك الأثاث يا ${cleanName}! وصل الأثاث لبيتك في لعبة موبيليات المصطفى — وتابعنا على الفيسبوك عشان كل يوم ألعاب جديدة: ${gameUrl}`;
    const waShare = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    const fbShare = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(gameUrl)}`;
    const nativeShare = async () => {
        const nav = navigator as Navigator & { share?: (data: { title?: string; text?: string; url?: string }) => Promise<void> };
        if (!nav.share) { await copyLink(); return; }
        try {
            await nav.share({ title: 'لعبة الطريق: وصّل الأثاث', text: shareText, url: gameUrl });
        } catch { /* اللاعب قفل نافذة المشاركة */ }
    };

    const roadD = road ? road.pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') : '';
    const signSize = Math.min(20, dims.w * 0.05);

    return (
        <div className="road-modal" role="dialog" aria-label="لعبة الطريق">
            <div className="road-top">
                <button type="button" className="road-close" onClick={onClose} aria-label="اقفل اللعبه"><IconClose size={18} /></button>
                <p className="road-brand">لعبة الطريق · موبيليات المصطفى</p>
            </div>
            <div className="road-body">
                {stage === 'name' && (
                    <section className="road-name">
                        <p className="store-eyebrow">لعبة جديدة</p>
                        <h2 className="road-h">وصّل عربية الأثاث</h2>
                        <p className="road-sub">عربية محمّلة بأثاث من المعرض، وطريق متعرّج فيه رصيف على الجانبين. امسك العربية بإصبعك واسحبها لحد بيتك قبل ما الـ ١٠ ثواني تخلص.</p>
                        <form
                            className="store-game-form"
                            onSubmit={(e) => {
                                e.preventDefault();
                                if (cleanName.length >= 2) { savePlayerName(cleanName); setRound((r) => r + 1); setStage('play'); }
                            }}
                        >
                            <label className="store-game-lbl" htmlFor="road-name">اسمك</label>
                            <input
                                id="road-name"
                                ref={inputRef}
                                className="store-game-input"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="اكتب اسمك هنا"
                                maxLength={20}
                                autoComplete="off"
                                enterKeyHint="go"
                            />
                            <button className="store-btn store-btn-gold store-game-go" type="submit" disabled={cleanName.length < 2}>يلا بينا</button>
                        </form>
                        <p className="road-note">لو لمست الرصيف، الأثاث بيقع والخسارة بتحصل. خليك في نص الطريق.</p>
                    </section>
                )}

                {stage === 'play' && (
                    <div className="road-stage">
                        <div className="road-hud">
                            <div className={`store-timer${timeLeft <= 3 ? ' store-timer-hot' : ''}`}>
                                <span className="store-timer-num">{arabicNum(Math.ceil(timeLeft))}</span>
                                <span className="store-timer-lbl">ثانيه باقيه</span>
                                <span className="store-timer-bar"><span style={{ width: `${Math.max(0, (timeLeft / ROAD_SECONDS) * 100)}%` }} /></span>
                            </div>
                            <p className="road-hint">امسك العربية بإصبعك واسحبها في الطريق</p>
                            <div className="road-progress"><span ref={barRef} /></div>
                            </div>
                        <div
                            className="road-wrap"
                            ref={wrapRef}
                            onPointerDown={(e) => {
                                if (stage !== 'play' || doneRef.current) return;
                                try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* مش كل المتصفحات بتسمح */ }
                                grabRef.current = { px: e.clientX, py: e.clientY, tx: posRef.current.x, ty: posRef.current.y };
                            }}
                            onPointerMove={(e) => {
                                const g = grabRef.current;
                                const r = roadRef.current;
                                if (!g || !r || doneRef.current) return;
                                const half = r.truck / 2;
                                const x = Math.max(half, Math.min(dims.w - half, g.tx + (e.clientX - g.px)));
                                const y = Math.max(half, Math.min(dims.h - half, g.ty + (e.clientY - g.py)));
                                posRef.current = { x, y };
                                const near = nearestOnRoad(r, x, y);
                                const a = r.pts[Math.max(0, near.i - 2)];
                                const b = r.pts[Math.min(r.pts.length - 1, near.i + 2)];
                                paint((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 90);
                                if (barRef.current) barRef.current.style.width = `${Math.min(100, near.t * 100).toFixed(1)}%`;
                                if (near.dist > r.roadW / 2 - r.truck * 0.45) { lose('hit'); return; }
                                if (near.t >= 0.97) winRound();
                            }}
                            onPointerUp={() => { grabRef.current = null; }}
                            onPointerCancel={() => { grabRef.current = null; }}
                        >
                            {dims.w > 0 && (
                                <svg className="road-svg" viewBox={`0 0 ${dims.w} ${dims.h}`} width="100%" height="100%" aria-hidden="true">
                                    <defs>
                                        <linearGradient id="roadBg" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#f6eddc" />
                                            <stop offset="100%" stopColor="#e6dac4" />
                                        </linearGradient>
                                    </defs>
                                    <rect x={0} y={0} width={dims.w} height={dims.h} fill="url(#roadBg)" />

                                    {/* الرصيف */}
                                    <path d={roadD} fill="none" stroke="#cfc7b7" strokeWidth={road ? road.roadW + road.truck * 0.9 : 0} strokeLinejoin="round" strokeLinecap="round" />
                                    {/* الطريق */}
                                    <path d={roadD} fill="none" stroke="#43474d" strokeWidth={road ? road.roadW : 0} strokeLinejoin="round" strokeLinecap="round" />
                                    {/* الخط الأصفر في النص */}
                                    <path d={roadD} fill="none" stroke="#f0d48a" strokeWidth={2.4} strokeDasharray="10 12" strokeLinecap="round" opacity={0.85} />

                                    {/* البيت في آخر الطريق */}
                                    <g>
                                        <rect x={0} y={0} width={dims.w} height={94} fill="#e3d7c2" />
                                        <text x={dims.w / 2} y={16} textAnchor="middle" fill="#6b4a30" fontSize={11} fontWeight={800} fontFamily="Cairo, system-ui, sans-serif">البيت</text>
                                        <polygon points={`${dims.w / 2 - 52},48 ${dims.w / 2},18 ${dims.w / 2 + 52},48`} fill="#8c5a3c" />
                                        <rect x={dims.w / 2 - 42} y={48} width={84} height={44} rx={4} fill="#f2e7d2" />
                                        <rect x={dims.w / 2 - 9} y={66} width={18} height={26} rx={2} fill="#8c5a3c" />
                                        <rect x={dims.w / 2 - 33} y={58} width={15} height={13} rx={2} fill="#9cc4dd" />
                                        <rect x={dims.w / 2 + 18} y={58} width={15} height={13} rx={2} fill="#9cc4dd" />
                                    </g>

                                    {/* المعرض تحت */}
                                    <g>
                                        <rect x={0} y={dims.h - 70} width={dims.w} height={70} fill="#2f3a33" />
                                        <rect x={0} y={dims.h - 70} width={dims.w} height={4} fill="#c9a96a" />
                                        <text x={dims.w / 2} y={dims.h - 32} textAnchor="middle" fill="#f2dfae" fontSize={signSize} fontWeight={800} fontFamily="Cairo, system-ui, sans-serif">موبيليات المصطفى</text>
                                        <text x={dims.w / 2} y={dims.h - 12} textAnchor="middle" fill="rgba(242,223,174,.62)" fontSize={Math.max(8, signSize * 0.55)} fontWeight={700} fontFamily="Cairo, system-ui, sans-serif">المعرض</text>
                                    </g>

                                    {road && (
                                        <g ref={truckRef}>
                                            <RoadTruck u={road.truck} />
                                        </g>
                                    )}
                                </svg>
                            )}
                            </div>
                    </div>
                )}

                {stage === 'lose' && (
                    <section className="road-lose">
                        <div className="road-lose-face" aria-hidden="true">{reason === 'hit' ? '💥' : '⏰'}</div>
                        <h2 className="road-h">{reason === 'hit' ? `خبطت في الرصيف يا ${cleanName}` : `خلص الوقت يا ${cleanName}`}</h2>
                        <p className="road-sub">
                            {reason === 'hit'
                                ? 'العربية لمست الرصيف والأثاث كان هيقع. خليك في نص الطريق وجرب تاني.'
                                : 'كان عندك ١٠ ثواني بس توصل بيها لبيتك. جرب تاني وأسرع شويه.'}
                        </p>
                        <div className="road-actions">
                            <button type="button" className="store-btn store-btn-gold" onClick={retry}>حاول تاني</button>
                            <button type="button" className="store-btn" onClick={() => { setStage('name'); setName(''); }}>اغير الاسم</button>
                            </div>
                    </section>
                )}

                {stage === 'win' && (
                    <section className="road-win">
                        <p className="store-eyebrow">وصلت يا {cleanName}</p>
                        <h2 className="road-h road-win-h">مبروك الأثاث يا {cleanName}</h2>
                        <p className="road-sub">وصل الأثاث لبيتك في الوقت.</p>
                        <div className="store-party" aria-hidden="true">
                            {Array.from({ length: 20 }).map((_, i) => (
                                <span key={i} style={{ background: balloonColors[i % balloonColors.length], left: `${3 + i * 4.8}%`, animationDelay: `${(i % 10) * 0.09}s` }} />
                            ))}
                        </div>
                        <p className="store-game-popline">
                            'مبروك عليك أثاثك 🎉'
                        </p>
                        <div className="store-quiz-share">
                            <a className="store-btn store-btn-gold" href={waShare} target="_blank" rel="noopener noreferrer">
                                <IconWhatsApp size={17} /> ابعت اللعبه على واتساب
                            </a>
                            <button type="button" className="store-btn" onClick={nativeShare}>شارك من موبايلك</button>
                            <a className="store-btn" href={fbShare} target="_blank" rel="noopener noreferrer">
                                <IconFacebook size={17} /> شارك على فيسبوك
                            </a>
                            <a className="store-follow" href={store.facebook} target="_blank" rel="noopener noreferrer">
                                    <IconFacebook size={17} /> تابعنا على الفيس كل يوم لعبه جديده
                                </a>
                            <button type="button" className="store-btn" onClick={retry}>العب تاني</button>
                            </div>
                    </section>
                )}
            </div>
        </div>
    );
}

/* ---------- تجارب المتجر ---------- */
// الألعاب والتجارب بقت في ملف docs/experiences.json، وصفحة «الألعاب والتجارب» في
// لوحة التحكم بتعدّله: كل لعبة ليها «تظهر في المتجر» أو «مخفية»، وأم هيما تقدر
// تضيف لعبة جديدة بالاسم واللينك من غير كود. القايمة اللي تحت احتياطية لو الملف مش موجود.
type StoreExperience = { title: string; sub: string; to: string; icon: string; show: boolean };

const DEFAULT_EXPERIENCES: StoreExperience[] = [
    { title: 'ذوقك إيه؟', sub: 'اختار ركنه وغرفة نوم وسفره ومطبخ، والكاميرا تدخل بيتك', to: '/game', icon: 'sparkle', show: true },
    { title: 'الاختلافات الخمسة', sub: 'صورتين لنفس الغرفة، وخمس حاجات مخبية في واحدة منهم بس', to: '/experiences/differences5', icon: 'grid', show: true },
    { title: 'لعبة المتاهة', sub: 'خمس مراحل، كل مرحلة تلات مداخل وطريق واحد بس بيوصل للقطعة', to: '/experiences/maze', icon: 'grid', show: true },
    { title: 'صمّم غرفتك 3D', sub: 'اسحب الكنبة والترابيزة والسجادة في غرفة بمنظور، وخد نقاط على التنسيق', to: '/experiences/room3d', icon: 'grid', show: true },
    { title: 'خمّن الغرفة دي', sub: 'صورة غرفة مغششة وتلات اختيارات: اختار الصح واعرف شكلك صح ولا غلط', to: '/experiences/guessroom', icon: 'sparkle', show: true },
    { title: 'ابحث عن اللوجو', sub: 'في كل صورة خمس لوجوهات مخبية من لوجو المتجر. دوس على اللوجو لما تلاقيه', to: '/experiences/differences', icon: 'split', show: true },
    { title: 'وصّل الأثاث لبيتك', sub: 'سوق عربية الأثاث من المعرض لبيتك في ١٠ ثواني', to: '/?game=road', icon: 'tour', show: true },
    { title: 'صمم ذوقك', sub: 'اختار الغرفة ولون الحيطة ولون الأثاث، وشوف الشكل والتصميمات', to: '/experiences/taste', icon: 'palette', show: true },
    { title: 'جولة داخل المعرض', sub: 'لف في المعرض قسم قسم، ودوس «عجبتني» على اللي يعجبك', to: '/experiences/tour', icon: 'tour', show: false },
    { title: 'جوله في المصنع', sub: 'امشي على محطات المصنع من مخزن الأخشاب لحد المعرض، وشوف صور كل مرحلة', to: '/experiences/factory', icon: 'tour', show: true },
    { title: 'بروفايل بيتك', sub: 'أربع أسئلة صغيرة، ونقولك القطع والمقاسات والخامات اللي تناسب بيتك', to: '/experiences/profile', icon: 'palette', show: true },
];


// التجارب بتيجي من الملف اللي بيوصل قبل ما الواجهة تتركّب (main.tsx).
// «مخفية» بس هي اللي بتخفي اللعبة؛ أي قيمة تانية أو مفيش قيمة = ظاهرة.
// «بروفايل بيتك» مالوش بند في قايمة التجارب: مفتاحه الوحيد في «المظهر» (theme.json).
// لما يكون مفتوح بيتحط أول كارت في صفحة التجارب، ولو مقفول مفيش أي أثر ليه.
const PROFILE_EXPERIENCE: StoreExperience = {
    title: 'بروفايل بيتك',
    sub: 'أربع أسئلة صغيرة: مين في البيت، ومقاس الأوضة، والألوان، والميزانية — ونقولك إيه اللي يناسبك',
    to: '/experiences/profile',
    icon: 'palette',
    show: true,
};

function storeExperiences(): StoreExperience[] {
    const live: any = (globalThis as any).__STORE_DATA__;
    const raw = live && Array.isArray(live.experiences) ? live.experiences : null;
    if (!raw || raw.length === 0) return DEFAULT_EXPERIENCES;
    const clean = raw
        .filter((e: any) => e && typeof e.title === 'string' && e.title.trim() && typeof e.to === 'string' && e.to.trim())
        .map((e: any) => ({
            title: String(e.title).trim(),
            sub: typeof e.sub === 'string' ? e.sub.trim() : '',
            to: String(e.to).trim(),
            icon: typeof e.icon === 'string' && e.icon.trim() ? e.icon.trim() : 'sparkle',
            show: !(e.show === 'hide' || e.show === 'no' || e.show === false),
        }));
    const list = clean.length ? clean : DEFAULT_EXPERIENCES;
    const rest = list.filter((e) => e.to !== '/experiences/profile');
    return profileOn() ? [PROFILE_EXPERIENCE, ...rest] : rest;
}

function visibleExperiences(): StoreExperience[] {
    return storeExperiences().filter((e) => e.show);
}

// لينك اللعبة: جوّه المتجر بـ Link، ولو لينك خارجي بيفتح في تاب جديد
function ExpLink({ to, className, children }: { to: string; className?: string; children: React.ReactNode }) {
    if (/^https?:\/\//i.test(to)) {
        return <a className={className} href={to} target="_blank" rel="noopener noreferrer">{children}</a>;
    }
    return <Link to={to} className={className}>{children}</Link>;
}

const EXP_PATHS: Record<string, string> = {
    split: 'M3.5 4.5h7v15h-7zM13.5 4.5h7v15h-7z',
    sparkle: 'M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7zM18.5 16.6l.6 1.8 1.8.6-1.8.6-.6 1.8-.6-1.8-1.8-.6 1.8-.6z',
    palette: 'M12 3.5a8.5 8.5 0 1 0 0 17h1.4a1.9 1.9 0 0 0 0-3.8h-.9a1.9 1.9 0 0 1 0-3.8h3.9a3.6 3.6 0 0 0 3.6-3.6c0-3.2-3.6-5.8-8-5.8z',
    tour: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM10 8.6l6 3.4-6 3.4z',
    grid: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z',
};

function ExpIcon({ name, size = 22 }: { name: string; size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={EXP_PATHS[name] || EXP_PATHS.sparkle} />
        </svg>
    );
}

// مدخل واحد في الرئيسية بنفس ستايل لمبة «العب» المعلّقة.
function ExperiencesEntry() {
    return (
        <section className="store-sec store-exp-sec">
            <Link to="/experiences" className="store-exp-entry" aria-label="تجارب المتجر">
                <span className="store-exp-lamp" aria-hidden="true">
                    <span className="store-lamp-cord" />
                    <span className="store-lamp-bulb"><span className="store-lamp-txt">العب</span></span>
                </span>
                <span className="store-exp-body">
                    <span className="store-exp-eyebrow">تجارب المتجر</span>
                    <span className="store-exp-title">جرّب المتجر قبل ما تشتري</span>
                    <span className="store-exp-sub">ابحث عن اللوجو، صمم ذوقك، جولة في المصنع، وجرّب ألعاب المتجر</span>
                </span>
                <span className="store-exp-go" aria-hidden="true">←</span>
            </Link>
        </section>
    );
}

/* ---------- اسم اللاعب ---------- */
// أول ما حد يفتح بوابة التجارب بنسأله اسمه الأول مرة واحدة، ونحفظه على جهازه
// عشان نناديه بيه جوه الألعاب («مبروك يا …») وفي زيارته الجاية.
const NAME_KEY = 'store-player-name';

function readPlayerName(): string {
    try { return (window.localStorage.getItem(NAME_KEY) || '').trim(); } catch { return ''; }
}

function savePlayerName(raw: string): string {
    const clean = raw.replace(/\s+/g, ' ').trim().slice(0, 24);
    if (clean) {
        try { window.localStorage.setItem(NAME_KEY, clean); } catch { /* ignore */ }
    }
    return clean;
}

function usePlayerName() {
    const [name, setName] = useState<string>(() => readPlayerName());
    const save = (raw: string) => {
        const clean = savePlayerName(raw);
        if (clean) setName(clean);
    };
    return { name, save };
}

function NameSheet({ initial = '', onSave }: { initial?: string; onSave: (n: string) => void }) {
    const [v, setV] = useState(initial);
    const input = useRef<HTMLInputElement | null>(null);
    useEffect(() => {
        const t = window.setTimeout(() => input.current?.focus(), 220);
        return () => window.clearTimeout(t);
    }, []);
    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (v.trim()) onSave(v);
    };
    return (
        <div className="name-gate" role="dialog" aria-modal="true" aria-labelledby="name-gate-title">
            <form className="name-card" onSubmit={submit}>
                <span className="name-badge" aria-hidden="true"><ExpIcon name="sparkle" size={20} /></span>
                <h2 className="name-title" id="name-gate-title">اسمك إيه؟</h2>
                <p className="name-sub">اكتب اسمك الأول عشان نناديك بيه جوه الألعاب.</p>
                <input
                    ref={input}
                    className="name-input"
                    value={v}
                    onChange={(e) => setV(e.target.value)}
                    placeholder="اسمك الأول"
                    maxLength={24}
                    autoComplete="given-name"
                    enterKeyHint="go"
                    aria-label="اسمك الأول"
                />
                <button type="submit" className="store-btn store-btn-gold name-btn" disabled={!v.trim()}>يلا نلعب</button>
                <p className="name-note">هنفتكر الاسم في زيارتك الجاية على نفس الموبايل.</p>
            </form>
        </div>
    );
}

const FIVE_LABEL: Record<string, string> = { keys: 'مفاتيح', rose: 'وردة', phone: 'موبايل', sunglasses: 'نظارة شمسية', bag: 'حقيبة' };
const FIVE_ORDER = ['keys', 'rose', 'phone', 'sunglasses', 'bag'];

type FivePoint = { x: number; y: number; r: number };
type FiveLevel = { id: string; cat: string; a: string; b: string; kinds: string[]; points: FivePoint[] };

function FiveThingsPage() {
    usePageMeta({
        title: `الاختلافات الخمسة | ${SITE_NAME}`,
        description: 'صورتين لنفس الغرفة: في واحدة خمس حاجات (مفاتيح، وردة، موبايل، نظارة شمسية، حقيبة) والتانية مفيهاش. دوّر على الخمسة كلهم.',
        image: DIFF_COVER,
    });
    const { name, save } = usePlayerName();
    const [levels, setLevels] = useState<FiveLevel[] | null>(null);
    const [idx, setIdx] = useState(() => {
        try {
            const v = Number(window.localStorage.getItem('diff5-level') || '0');
            return Number.isFinite(v) && v > 0 ? v : 0;
        } catch { return 0; }
    });
    const [found, setFound] = useState<number[]>([]);
    const [miss, setMiss] = useState<{ x: number; y: number; side: 'a' | 'b'; id: number } | null>(null);
    const [won, setWon] = useState(false);
    const missTimer = useRef<number | null>(null);
    const nextTimer = useRef<number | null>(null);

    useEffect(() => {
        let alive = true;
        fetch('/differences5.json')
            .then((r) => r.json())
            .then((j) => { if (alive) setLevels(Array.isArray(j.levels) ? j.levels : []); })
            .catch(() => { if (alive) setLevels([]); });
        return () => {
            alive = false;
            if (missTimer.current) window.clearTimeout(missTimer.current);
            if (nextTimer.current) window.clearTimeout(nextTimer.current);
        };
    }, []);

    const level = levels && levels.length ? levels[Math.min(idx, levels.length - 1)] : null;
    const total = levels ? levels.length : 0;

    const goLevel = (next: number) => {
        if (!levels || !levels.length) return;
        if (missTimer.current) window.clearTimeout(missTimer.current);
        if (nextTimer.current) window.clearTimeout(nextTimer.current);
        const n = ((next % levels.length) + levels.length) % levels.length;
        setIdx(n);
        setFound([]);
        setWon(false);
        setMiss(null);
        try { window.localStorage.setItem('diff5-level', String(n)); } catch { /* ignore */ }
    };

    const tap = (e: React.MouseEvent<HTMLDivElement>, side: 'a' | 'b') => {
        if (!level || won) return;
        const box = e.currentTarget.getBoundingClientRect();
        if (!box.width) return;
        const x = (e.clientX - box.left) / box.width;
        const y = (e.clientY - box.top) / box.height;
        const ratio = box.height / box.width;
        const hit = level.points.findIndex((p, i) => !found.includes(i) && Math.hypot(p.x - x, (p.y - y) * ratio) <= Math.max(p.r, 0.04) * 1.15);
        if (hit >= 0) {
            const next = [...found, hit];
            setFound(next);
            if (missTimer.current) window.clearTimeout(missTimer.current);
            setMiss(null);
            if (next.length >= level.points.length) {
                setWon(true);
                nextTimer.current = window.setTimeout(() => goLevel(idx + 1), 3000);
            }
        } else {
            setMiss({ x, y, side, id: Date.now() });
            if (missTimer.current) window.clearTimeout(missTimer.current);
            missTimer.current = window.setTimeout(() => setMiss(null), 700);
        }
    };

    return (
        <Shell>
            {!name && <NameSheet onSave={save} />}
            <GameBar />
            <nav className="store-crumb" aria-label="مسار"><Link to="/">الرئيسية</Link><span>‹</span><Link to="/experiences">تجارب المتجر</Link><span>‹</span><span>الاختلافات الخمسة</span></nav>
            <div className="diff-head">
                <h1 className="store-title">الاختلافات الخمسة</h1>
                <p className="store-lead">صورتين لنفس الغرفة. في واحدة منهم خمس حاجات مخبية: مفاتيح، وردة، موبايل، نظارة شمسية، وحقيبة. دوّر عليهم ودوس على كل حاجة تلاقيها.</p>
            </div>
            {!levels && <p className="store-lead diff-loading">بنجهّز المراحل…</p>}
            {levels && !levels.length && <p className="store-lead diff-loading">اللعبة بتجهّز، جرّب تحديث الصفحة بعد شوية.</p>}
            {level && (
                <>
                    <div className="diff-bar">
                        <span className="diff-chip">مرحلة {arabicNum(idx + 1)} من {arabicNum(total)}</span>
                        <span className="diff-chip diff-chip-found">لاقيت {arabicNum(found.length)} من {arabicNum(level.points.length)}</span>
                    </div>
                    <div className="diff5-legend">
                        {FIVE_ORDER.map((k) => {
                            const at = (level.kinds || []).indexOf(k);
                            const got = at >= 0 && found.includes(at);
                            return <span key={k} className={`diff5-item${got ? ' on' : ''}`}>{FIVE_LABEL[k]}{got ? ' ✓' : ''}</span>;
                        })}
                    </div>
                    <div className="diff5-pair">
                        {(['a', 'b'] as const).map((side) => (
                            <div key={side} className="diff-frame" onClick={(e) => tap(e, side)} role="img" aria-label={side === 'a' ? 'الصورة الأصلية من غير الحاجات' : 'الصورة اللي فيها الحاجات الخمسة'}>
                                <img className="diff-img" src={side === 'a' ? level.a : level.b} alt={side === 'a' ? 'الصورة الأصلية من غير الحاجات' : 'الصورة اللي فيها الحاجات الخمسة'} draggable={false} />
                                <span className="diff-tag">{side === 'a' ? 'من غير الحاجات' : 'فيها الحاجات'}</span>
                                {level.points.map((p, i) => (found.includes(i) ? (
                                    <span key={`r${i}`} className="diff-ring" style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, width: `${p.r * 200}%` }} aria-hidden="true" />
                                ) : null))}
                                {miss && miss.side === side && (
                                    <span key={miss.id} className="diff-miss" style={{ left: `${miss.x * 100}%`, top: `${miss.y * 100}%` }} aria-hidden="true">✕</span>
                                )}
                                {side === 'b' && won && (
                                    <div className="diff-win">
                                        <span className="diff-win-emoji" aria-hidden="true">😄</span>
                                        <span className="diff-win-txt">مبروك{name ? ` يا ${name}` : ''}</span>
                                        <span className="diff-win-sub">لاقيت الخمسة كلهم</span>
                                        <button type="button" className="store-btn store-btn-gold" onClick={() => goLevel(idx + 1)}>المرحلة اللي بعدها</button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                    <div className="diff-actions">
                        <button type="button" className="store-btn store-btn-ghost" onClick={() => goLevel(idx - 1)}>المرحلة اللي فاتت</button>
                        <button type="button" className="store-btn store-btn-ghost" onClick={() => goLevel(idx + 1)}>مرحلة تانية</button>
                        <Link className="store-all" to="/experiences">شوف باقي التجارب ←</Link>
                    </div>
                </>
            )}
        </Shell>
    );
}

function ExperiencesPage() {
    usePageMeta({
        title: `تجارب المتجر | ${SITE_NAME}`,
        description: 'جرّب المتجر قبل ما تشتري: ابحث عن اللوجو، صمم ذوقك، جولة داخل المصنع، وخمّن الغرفة.',
        image: DIFF_COVER,
    });
    // الجاهز فوق من ملف اللوحة (docs/experiences.json)، واللي لسه بنجهّزه تحت
    const live = visibleExperiences();
    const { name, save } = usePlayerName();
    const [editName, setEditName] = useState(false);
    return (
        <Shell>
            {(!name || editName) && <NameSheet initial={name} onSave={(n) => { save(n); setEditName(false); }} />}
            <GameBar home />
            <nav className="store-crumb" aria-label="مسار"><Link to="/">الرئيسية</Link><span>‹</span><span>تجارب المتجر</span></nav>
            <h1 className="store-title">تجارب المتجر</h1>
            <p className="store-lead">أفكار تخليك تشوف أثاثك قبل ما تطلبه. بنفتحهم واحد ورا التاني.</p>
            {name && !editName && (
                <p className="exp-hello">أهلاً يا {name}<button type="button" className="exp-hello-edit" onClick={() => setEditName(true)}>تغيير الاسم</button></p>
            )}
            <h2 className="store-sec-title store-exp-h2">جاهز للعب</h2>
            <p className="store-sec-sub store-exp-h2sub">دوس على أي واحدة وابدأ.</p>
            <div className="store-exp-list">
                {live.map((exp, i) => (
                    <ExpLink key={`${exp.to}-${i}`} to={exp.to} className="store-expcard store-expcard-live">
                        <span className="store-expcard-num">{arabicNum(i + 1)}</span>
                        <span className="store-expcard-icon"><ExpIcon name={exp.icon} size={24} /></span>
                        <span className="store-expcard-title">{exp.title}</span>
                        <span className="store-expcard-sub">{exp.sub}</span>
                        <span className="store-expcard-tag">العب</span>
                    </ExpLink>
                ))}
            </div>

        </Shell>
    );
}

/* ---------- الاختلافات الخمسة ---------- */
// الصورة نفسها نضيفة. الاختلافات بقت خمس لوجوهات من لوجو المتجر، محطوطة على
// الصورة بأحجام وأماكن مختلفة. أول خمس مراحل كبيرة وواضحة، وبعد كده بتصغر
// وبتتخبّى أكتر. البيانات بتتولد بالسكربت scripts/gen-diff-spots.py.
const DIFF_COVER = '/photos/diff/cover.jpg';

type DiffSpot = { x: number; y: number; s: number };
type DiffLevel = { id: string; cat: string; img: string; spots: DiffSpot[] };

function DifferencesPage() {
    usePageMeta({
        title: `ابحث عن اللوجو | ${SITE_NAME}`,
        description: 'في كل صورة خمس لوجوهات مخبية من لوجو المتجر. دوس على اللوجو لما تلاقيه، ولما تلاقي الخمسة تنتقل للمرحلة اللي بعدها.',
        image: DIFF_COVER,
    });
    const { name, save } = usePlayerName();
    const [levels, setLevels] = useState<DiffLevel[] | null>(null);
    const [idx, setIdx] = useState(() => {
        try {
            const v = Number(window.localStorage.getItem('diff-level') || '0');
            return Number.isFinite(v) && v > 0 ? v : 0;
        } catch { return 0; }
    });
    const [found, setFound] = useState<number[]>([]);
    const [miss, setMiss] = useState<{ x: number; y: number; id: number } | null>(null);
    const [won, setWon] = useState(false);
    const missTimer = useRef<number | null>(null);
    const nextTimer = useRef<number | null>(null);

    useEffect(() => {
        let alive = true;
        fetch('/differences.json')
            .then((r) => r.json())
            .then((j) => { if (alive) setLevels(Array.isArray(j.levels) ? j.levels : []); })
            .catch(() => { if (alive) setLevels([]); });
        return () => {
            alive = false;
            if (missTimer.current) window.clearTimeout(missTimer.current);
            if (nextTimer.current) window.clearTimeout(nextTimer.current);
        };
    }, []);

    const level = levels && levels.length ? levels[Math.min(idx, levels.length - 1)] : null;
    const total = levels ? levels.length : 0;

    const goLevel = (next: number) => {
        if (!levels || !levels.length) return;
        if (missTimer.current) window.clearTimeout(missTimer.current);
        if (nextTimer.current) window.clearTimeout(nextTimer.current);
        const n = ((next % levels.length) + levels.length) % levels.length;
        setIdx(n);
        setFound([]);
        setWon(false);
        setMiss(null);
        try { window.localStorage.setItem('diff-level', String(n)); } catch { /* ignore */ }
    };

    const tap = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!level || won) return;
        const box = e.currentTarget.getBoundingClientRect();
        if (!box.width) return;
        const x = (e.clientX - box.left) / box.width;
        const y = (e.clientY - box.top) / box.height;
        const ratio = box.height / box.width;
        const hit = level.spots.findIndex((sp, i) => !found.includes(i) && Math.hypot(sp.x - x, (sp.y - y) * ratio) <= Math.max(sp.s * 0.78, 0.024));
        if (hit >= 0) {
            const next = [...found, hit];
            setFound(next);
            if (missTimer.current) window.clearTimeout(missTimer.current);
            setMiss(null);
            if (next.length >= level.spots.length) {
                setWon(true);
                nextTimer.current = window.setTimeout(() => goLevel(idx + 1), 2600);
            }
        } else {
            setMiss({ x, y, id: Date.now() });
            if (missTimer.current) window.clearTimeout(missTimer.current);
            missTimer.current = window.setTimeout(() => setMiss(null), 700);
        }
    };

    return (
        <Shell>
            {!name && <NameSheet onSave={save} />}
            <GameBar />
            <nav className="store-crumb" aria-label="مسار"><Link to="/">الرئيسية</Link><span>‹</span><Link to="/experiences">تجارب المتجر</Link><span>‹</span><span>ابحث عن اللوجو</span></nav>
            <div className="diff-head">
                <h1 className="store-title">ابحث عن اللوجو</h1>
                <p className="store-lead">في كل صورة خمس لوجوهات من لوجو المتجر مخبية في أماكن مختلفة. دوس على اللوجو لما تلاقيه، ولما تلاقي الخمسة تروح للمرحلة اللي بعدها.</p>
            </div>
            {!levels && <p className="store-lead diff-loading">بنجهّز المراحل…</p>}
            {levels && !levels.length && <p className="store-lead diff-loading">اللعبة بتجهّز، جرّب تحديث الصفحة بعد شوية.</p>}
            {level && (
                <>
                    <div className="diff-bar">
                        <span className="diff-chip">مرحلة {arabicNum(idx + 1)} من {arabicNum(total)}</span>
                        <span className="diff-chip diff-chip-found">لاقيت {arabicNum(found.length)} من {arabicNum(level.spots.length)}</span>
                        <span className="diff-dots" aria-hidden="true">
                            {level.spots.map((_, i) => <span key={i} className={`diff-dot${found.includes(i) ? ' on' : ''}`} />)}
                        </span>
                    </div>
                    <div className={`diff-board${won ? ' diff-board-won' : ''}`}>
                        <div className="diff-frame" onClick={tap} role="img" aria-label="صورة من المتجر عليها خمس لوجوهات مخبية">
                            <img className="diff-img" src={level.img} alt="صورة من المتجر عليها خمس لوجوهات مخبية" draggable={false} />
                            {level.spots.map((sp, i) => (found.includes(i) ? (
                                <span key={`r${i}`} className="diff-ring" style={{ left: `${sp.x * 100}%`, top: `${sp.y * 100}%`, width: `${sp.s * 200}%` }} aria-hidden="true" />
                            ) : (
                                <img
                                    key={`l${i}`}
                                    className="diff-logo"
                                    src={STORE_LOGO}
                                    alt=""
                                    aria-hidden="true"
                                    draggable={false}
                                    style={{ left: `${sp.x * 100}%`, top: `${sp.y * 100}%`, width: `${sp.s * 100}%` }}
                                />
                            )))}
                            {miss && (
                                <span key={miss.id} className="diff-miss" style={{ left: `${miss.x * 100}%`, top: `${miss.y * 100}%` }} aria-hidden="true">✕</span>
                            )}
                            {won && (
                                <div className="diff-win">
                                    <span className="diff-win-emoji" aria-hidden="true">😄</span>
                                    <span className="diff-win-txt">مبروك{name ? ` يا ${name}` : ''}</span>
                                    <span className="diff-win-sub">لاقيت الخمسة كلهم</span>
                                    <button type="button" className="store-btn store-btn-gold" onClick={() => goLevel(idx + 1)}>المرحلة اللي بعدها</button>
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="diff-actions">
                        <button type="button" className="store-btn store-btn-ghost" onClick={() => goLevel(idx - 1)}>المرحلة اللي فاتت</button>
                        <button type="button" className="store-btn store-btn-ghost" onClick={() => goLevel(idx + 1)}>مرحلة تانية</button>
                        <Link className="store-all" to="/experiences">شوف باقي التجارب ←</Link>
                    </div>
                </>
            )}
        </Shell>
    );
}

/* ---------- جولة داخل المعرض ---------- */
// العميل بيمشي قسم قسم زي المحل الحقيقي، بيدوس «عجبتني» على اللي يعجبه،
// وفي الآخر بتطلعله لستة بالقطع بالكود وزرار واحد يبعتها على واتساب المتجر.
const TOUR_KEY = 'store-tour-liked';
const TOUR_PER = 8;

type TourSection = { id: string; name: string; items: Product[] };

function tourCleanName(p: Product): string {
    return String(p.name || '').replace(/MOS\s*\d+[A-Z]?/i, '').replace(/\s+/g, ' ').trim() || p.name;
}

function readTourLiked(): string[] {
    try {
        const v = JSON.parse(window.localStorage.getItem(TOUR_KEY) || '[]');
        return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
    } catch { return []; }
}

function TourPage() {
    const sections = useMemo<TourSection[]>(() => orderedCategories
        .map((c) => ({
            id: String(c.id),
            name: c.name,
            items: products
                .filter((p) => String(p.categoryId) === String(c.id) && !!p.image)
                .slice()
                .sort((a, b) => Number(String(b.id).replace(/\D/g, '')) - Number(String(a.id).replace(/\D/g, '')))
                .slice(0, TOUR_PER),
        }))
        .filter((s) => s.items.length > 0), []);

    const byId = useMemo(() => {
        const map = new Map<string, Product>();
        products.forEach((p) => map.set(p.id, p));
        return map;
    }, []);

    const [stage, setStage] = useState<'intro' | 'walk' | 'between' | 'done'>('intro');
    const [sec, setSec] = useState(0);
    const [idx, setIdx] = useState(0);
    const [liked, setLiked] = useState<string[]>(() => readTourLiked());

    const total = sections.reduce((n, s) => n + s.items.length, 0);
    const section = sections[sec];
    const item = section ? section.items[idx] : undefined;
    const seen = sections.slice(0, sec).reduce((n, s) => n + s.items.length, 0) + idx + 1;
    const likedProducts = liked.map((id) => byId.get(id)).filter(Boolean) as Product[];

    usePageMeta({
        title: `جولة داخل المعرض | ${SITE_NAME}`,
        description: 'امشي في المعرض قسم قسم زي المحل، دوس «عجبتني» على اللي يعجبك، وابعت لستة اللي عجبك بالكود على واتساب المتجر.',
        image: (sections[0] && sections[0].items[0] && sections[0].items[0].image) || '/photos/hero-living-room.jpg',
    });

    const toggle = (id: string) => {
        setLiked((prev) => {
            const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
            try { window.localStorage.setItem(TOUR_KEY, JSON.stringify(next)); } catch { /* ignore */ }
            return next;
        });
    };

    const nextItem = () => {
        if (!section) return;
        if (idx + 1 < section.items.length) { setIdx(idx + 1); return; }
        if (sec + 1 < sections.length) { setStage('between'); return; }
        setStage('done');
    };

    const nextSection = () => {
        if (sec + 1 >= sections.length) { setStage('done'); return; }
        setSec(sec + 1);
        setIdx(0);
        setStage('walk');
    };

    const restart = () => { setSec(0); setIdx(0); setStage('walk'); };

    const waText = likedProducts.length
        ? 'السلام عليكم، عملت جولة في المعرض وعجبني:\n'
            + likedProducts.map((p) => `• ${tourCleanName(p)} — ${codeOf(p)}`).join('\n')
            + '\nممكن أعرف التفاصيل؟'
        : '';
    const waHref = `https://wa.me/${store.whatsapp}?text=${encodeURIComponent(waText)}`;

    return (
        <Shell>
            <GameBar />
            <nav className="store-crumb" aria-label="مسار"><Link to="/">الرئيسية</Link><span>‹</span><Link to="/experiences">تجارب المتجر</Link><span>‹</span><span>جولة داخل المعرض</span></nav>

            {stage === 'intro' && (
                <section className="tour-intro">
                    <h1 className="store-title">جولة داخل المعرض</h1>
                    <p className="store-lead">هنتحرك قسم قسم زي ما إنت ماشي في المحل. أي قطعة تعجبك دوس «عجبتني»، وفي آخر الجولة هنطلّعلك لستة بكل اللي عجبك بالكود، وتبعتها لنا على واتساب بزرار واحد.</p>
                    <ul className="tour-steps">
                        <li><span className="tour-num">{arabicNum(1)}</span> بنمشي قسم قسم: {sections.map((s) => s.name).slice(0, 5).join(' · ')} وكمان.</li>
                        <li><span className="tour-num">{arabicNum(2)}</span> كل قطعة تعجبك، دوس «عجبتني» وهنحفظها لك.</li>
                        <li><span className="tour-num">{arabicNum(3)}</span> في الآخر لستة بالكود، وزرار يبعتها على واتساب. تقدر تخلص في أي وقت.</li>
                    </ul>
                    <button type="button" className="store-btn store-btn-gold tour-start" onClick={() => { setSec(0); setIdx(0); setStage('walk'); }}>يلا نبدأ الجولة</button>
                    <p className="tour-meta">{arabicNum(sections.length)} أقسام · {arabicNum(total)} موديل</p>
                </section>
            )}

            {stage === 'walk' && section && item && (
                <section className="tour-walk">
                    <div className="tour-top">
                        <span className="tour-sec">قسم {section.name} · {arabicNum(idx + 1)} من {arabicNum(section.items.length)}</span>
                        <button type="button" className="tour-finish" onClick={() => setStage('done')}>خلصت الجولة</button>
                    </div>
                    <div className="tour-progress" aria-hidden="true"><span style={{ width: `${Math.round((seen / Math.max(1, total)) * 100)}%` }} /></div>
                    <div className="tour-card">
                        <img className="tour-img" src={item.image} alt={tourCleanName(item)} draggable={false} />
                        <div className="tour-body">
                            <span className="tour-code">{codeOf(item)}</span>
                            <h2 className="tour-name">{tourCleanName(item)}</h2>
                            {item.short && <p className="tour-short">{item.short}</p>}
                        </div>
                    </div>
                    <div className="tour-actions">
                        <button
                            type="button"
                            className={liked.includes(item.id) ? 'tour-like tour-like-on' : 'tour-like'}
                            onClick={() => toggle(item.id)}
                            aria-pressed={liked.includes(item.id)}
                        >
                            <span aria-hidden="true">{liked.includes(item.id) ? '♥' : '♡'}</span> عجبتني
                        </button>
                        <button type="button" className="store-btn store-btn-gold tour-next" onClick={nextItem}>اللي بعده ←</button>
                    </div>
                    <div className="tour-under">
                        {idx > 0 && <button type="button" className="tour-back" onClick={() => setIdx(idx - 1)}>↩ اللي فات</button>}
                        <span className="tour-liked-count">عجبك {arabicNum(liked.length)} قطعة</span>
                    </div>
                </section>
            )}

            {stage === 'between' && section && (
                <section className="tour-between">
                    <p className="store-eyebrow">خلصت قسم {section.name}</p>
                    <h2 className="tour-between-h">يلا ندخل {sections[sec + 1] ? sections[sec + 1].name : 'آخر قسم'}</h2>
                    <p className="store-lead">عجبك لحد دلوقتي {arabicNum(liked.length)} قطعة. تقدر تكمّل، أو تشوف اللستة وتخلص.</p>
                    <button type="button" className="store-btn store-btn-gold tour-start" onClick={nextSection}>كمّل للقسم اللي بعده</button>
                    <button type="button" className="tour-linkbtn" onClick={() => setStage('done')}>شوف اللستة اللي عجبتني</button>
                </section>
            )}

            {stage === 'done' && (
                <section className="tour-done">
                    <h1 className="store-title">خلصت الجولة</h1>
                    {likedProducts.length > 0 ? (
                        <>
                            <p className="store-lead">القطع اللي عجبتك: {arabicNum(likedProducts.length)}</p>
                            <ul className="tour-list">
                                {likedProducts.map((p) => (
                                    <li key={p.id} className="tour-row">
                                        <img className="tour-row-img" src={p.image} alt="" />
                                        <div className="tour-row-body">
                                            <span className="tour-row-name">{tourCleanName(p)}</span>
                                            <span className="tour-code">{codeOf(p)}</span>
                                        </div>
                                        <button type="button" className="tour-remove" onClick={() => toggle(p.id)} aria-label="شيل من اللستة">✕</button>
                                    </li>
                                ))}
                            </ul>
                            <a className="store-btn store-btn-gold tour-wa" href={waHref} target="_blank" rel="noopener noreferrer">ابعت اللستة على واتساب</a>
                            <p className="tour-note">اللستة بتتفتح في واتساب جاهزة، وانت بس بتدوس إرسال.</p>
                        </>
                    ) : (
                        <p className="store-lead">لسه محبتش حاجة. ارجع كمّل الجولة وشوف اللي يعجبك.</p>
                    )}
                    <div className="tour-done-actions">
                        <button type="button" className="store-btn store-btn-ghost" onClick={() => setStage('walk')}>كمّل الجولة</button>
                        <button type="button" className="store-btn store-btn-ghost" onClick={restart}>جولة من الأول</button>
                        <Link className="store-all" to="/experiences">شوف باقي التجارب ←</Link>
                    </div>
                </section>
            )}
        </Shell>
    );
}

/* ---------- لعبة المتاهة: خمس مراحل ---------- */
// كل مرحلة متاهة بتلات مداخل وطريق صح واحد، والهدف صورة قطعة حقيقية من قسم مختلف في المتجر.
// الشبكة ١٩×١٩: '#' حيطة و'.' طريق، وفي النص غرفة ٥×٥ فيها صورة القطعة.
const MAZE_CELL = 22;
const MAZE_PAD = 26;
const MAZE_SIZE = MAZE_PAD * 2 + 19 * MAZE_CELL;

type MazeLevel = { cat: string; item: string; code: string; img: string; grid: string[] };

const MAZE_LEVELS: MazeLevel[] = [
    {
        cat: 'ركنة',
        item: 'ركنة منجّدة بمساحة جلوس واسعة',
        code: 'MOS1966',
        img: '/photos/corner/mos-1966.jpg',
        grid: [
            '###################',
            '#.....#.......#...#',
            '#.###.#.#.###.###.#',
            '#.#...#.#...#...#.#',
            '#.#.###.###.###.#.#',
            '..#.......#...#.#.#',
            '#.#############.#.#',
            '#.#...#.....#.#...#',
            '#.###.#.....#.#####',
            '#.....#.....#.....#',
            '#######.....#.###.#',
            '#.....#.....#.#....',
            '#.###.#.#######.#.#',
            '#.#.#...#...#...#.#',
            '#.#.#####.#.#####.#',
            '#.....#...#.#...#.#',
            '#####.#####.#.#.#.#',
            '#...........#.#...#',
            '###########.#######',
        ],
    },
    {
        cat: 'غرفة نوم',
        item: 'غرفة نوم بسرير منجّد زيتي وحائط خشب بإضاءة',
        code: 'MOS1996',
        img: '/photos/bedroom/mos-1996.jpg',
        grid: [
            '###################',
            '#.......##....#...#',
            '###.###.#.###.#.#.#',
            '#...#.#...#...#.#.#',
            '#.###.#####.#####.#',
            '..#...........#...#',
            '#.###########.#.#.#',
            '#.....#.....#...#.#',
            '#####.#.....#####.#',
            '#.....#.....#.....#',
            '#.###.#.....#####.#',
            '#...#.#.........#..',
            '#.#.###########.###',
            '#.#.....#.....#...#',
            '#.#####.#.###.###.#',
            '#.#...#...#.#...#.#',
            '#.#.#.#####.###.#.#',
            '#..##.........#...#',
            '###########.#######',
        ],
    },
    {
        cat: 'سفرة',
        item: 'سفرة ترافرتين مدورة بقاعدة سوداء ووحدة عرض بلوط',
        code: 'MOS1990',
        img: '/photos/dining/mos-1990.jpg',
        grid: [
            '###################',
            '#.........#.......#',
            '#.###.#.###.#####.#',
            '#.#...#.#...#.#...#',
            '#.#.###.#.###.#.###',
            '..#...#.#...#...#.#',
            '#.###.#####.#.###.#',
            '#...#.#.....#.#...#',
            '#####.#.....#.#.#.#',
            '#.....#.....#.#.#.#',
            '#.###.#.....#.###.#',
            '#.#...#.....#.#....',
            '#.#.#########.#.#.#',
            '#.#.....#...#...#.#',
            '#.#.#####.#.#####.#',
            '#.#.#..##.#.....#.#',
            '#.###.#.#.###.###.#',
            '#.....#.....##....#',
            '###########.#######',
        ],
    },
    {
        cat: 'مطبخ',
        item: 'مطبخ بوحدات وخشب فاتح وسطح عمل خشب',
        code: 'MOS1948',
        img: '/photos/kitchen/mos-1948.jpg',
        grid: [
            '###################',
            '#.....#...#.....#.#',
            '#.###.#.#.#.###.#.#',
            '#.#.....#.#.#.#.#.#',
            '#.#########.#.#.#.#',
            '..#...........#.#.#',
            '#.#.###########.#.#',
            '#.#...#.......#.#.#',
            '#.###.#.....#.#.#.#',
            '#...#.#.....#...#.#',
            '#.#.#.#.....#####.#',
            '###.#.#.....#......',
            '#.###.#########.#.#',
            '#.#...#.......#.#.#',
            '#.#.###.#####.#.###',
            '#...#...#...#.#..##',
            '#.###.###.#.#.###.#',
            '#.....#...#.......#',
            '###########.#######',
        ],
    },
    {
        cat: 'انتريه',
        item: 'انتريه بكنبتين بيج وكراسي كحلي وترابيزة زجاج',
        code: 'MOS1992',
        img: '/photos/salon/mos-1992.jpg',
        grid: [
            '###################',
            '#...#.......#.....#',
            '#.#.#.###.###.###.#',
            '#.#.....#.....#...#',
            '#.#######.#####.#.#',
            '..#.....#...#...#.#',
            '###.###.#####.###.#',
            '#...#.#.....#.#.###',
            '#.###.#.....#.#.#.#',
            '#.....#.....#.#.#.#',
            '#####.#.....#.#.#.#',
            '#.#...#.....#.#..#.',
            '#.#.#########.#.###',
            '#...#.........#.#.#',
            '#.#########.###.#.#',
            '#.....#.....#.#.#.#',
            '#####.#.#####.#.#.#',
            '#.......#.........#',
            '###########.#######',
        ],
    },
];

const MAZE_ENTS = [
    { key: 'A', r: 5, c: 0, ir: 5, ic: 1 },
    { key: 'B', r: 18, c: 11, ir: 17, ic: 11 },
    { key: 'C', r: 11, c: 18, ir: 11, ic: 17 },
];

// بلونات الفوز: مكانها ولونها وتأخير حركتها
const MAZE_BALLOONS = [
    { l: 6, t: 4, c: '#e5484d', d: 0 },
    { l: 26, t: 0, c: '#f5d34a', d: 0.4 },
    { l: 46, t: 6, c: '#4ade80', d: 0.9 },
    { l: 66, t: 1, c: '#60a5fa', d: 0.2 },
    { l: 82, t: 10, c: '#c084fc', d: 1.1 },
    { l: 14, t: 22, c: '#fb923c', d: 0.7 },
    { l: 58, t: 20, c: '#22d3ee', d: 1.4 },
];

const mazeIsRoom = (r: number, c: number) => r >= 7 && r <= 11 && c >= 7 && c <= 11;
const mazeOpen = (grid: string[], r: number, c: number) => r >= 0 && c >= 0 && r < 19 && c < 19 && grid[r][c] === '.';
const mazeX = (c: number) => MAZE_PAD + c * MAZE_CELL + MAZE_CELL / 2;
// خلية الطريق بتتمد نص بكسل على الجهة المفتوحة عشان ميبانش خط فاضي بين الخلايا المتصلة.
const mazeCellRect = (grid: string[], r: number, c: number) => {
    const half = 0.55;
    const l = mazeOpen(grid, r, c - 1) ? half : 0;
    const rr = mazeOpen(grid, r, c + 1) ? half : 0;
    const u = mazeOpen(grid, r - 1, c) ? half : 0;
    const d = mazeOpen(grid, r + 1, c) ? half : 0;
    return {
        x: MAZE_PAD + c * MAZE_CELL - l,
        y: MAZE_PAD + r * MAZE_CELL - u,
        width: MAZE_CELL + l + rr,
        height: MAZE_CELL + u + d,
    };
};
const mazeY = (r: number) => MAZE_PAD + r * MAZE_CELL + MAZE_CELL / 2;

// مسار من المدخل: لو وصل لغرفة الهدف يبقى المدخل صح، ولو الطريق مسدود بنمشي لآخر نقطة ممكنة.
function mazeRoute(grid: string[], sr: number, sc: number) {
    const key = (r: number, c: number) => `${r},${c}`;
    const prev = new Map<string, string | null>([[key(sr, sc), null]]);
    const dist = new Map<string, number>([[key(sr, sc), 0]]);
    const queue: [number, number][] = [[sr, sc]];
    const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let goal: [number, number] | null = null;
    let far: [number, number] = [sr, sc];
    let farD = 0;
    for (let i = 0; i < queue.length; i += 1) {
        const [r, c] = queue[i];
        if (mazeIsRoom(r, c)) { goal = [r, c]; break; }
        const d = dist.get(key(r, c)) ?? 0;
        if (d > farD) { farD = d; far = [r, c]; }
        for (const [dr, dc] of steps) {
            const nr = r + dr;
            const nc = c + dc;
            if (!mazeOpen(grid, nr, nc) || prev.has(key(nr, nc))) continue;
            prev.set(key(nr, nc), key(r, c));
            dist.set(key(nr, nc), d + 1);
            queue.push([nr, nc]);
        }
    }
    const end = goal ?? far;
    const path: [number, number][] = [];
    let cur: string | null = key(end[0], end[1]);
    while (cur) {
        const [r, c] = cur.split(',').map(Number);
        path.push([r, c]);
        cur = prev.get(cur) ?? null;
    }
    path.reverse();
    return { path, won: Boolean(goal) };
}

function MazePage() {
    usePageMeta({
        title: `لعبة المتاهة | ${SITE_NAME}`,
        description: 'خمس مراحل متاهة، كل مرحلة تلات مداخل وطريق واحد بس بيوصل للقطعة. اختار المدخل الصح واوصل لقطعة من قسم مختلف في المتجر.',
        image: MAZE_LEVELS[0].img,
    });
    const { name, save } = usePlayerName();
    const [editName, setEditName] = useState(false);
    const [level, setLevel] = useState(0);
    const [phase, setPhase] = useState<'play' | 'walk' | 'win' | 'done'>('play');
    const [ball, setBall] = useState<{ x: number; y: number } | null>(null);
    const [trail, setTrail] = useState<string[]>([]);
    const [pick, setPick] = useState<string | null>(null);
    const [toast, setToast] = useState('');
    const [popped, setPopped] = useState<number[]>([]);
    const stepRef = useRef<number | null>(null);
    const player = name.trim();
    const L = MAZE_LEVELS[level];

    useEffect(() => () => { if (stepRef.current) window.clearInterval(stepRef.current); }, []);

    const stopWalk = () => {
        if (stepRef.current) window.clearInterval(stepRef.current);
        stepRef.current = null;
    };

    const restart = () => {
        stopWalk();
        setBall(null);
        setTrail([]);
        setPick(null);
        setToast('');
        setPopped([]);
        setPhase('play');
    };

    const popBalloon = (i: number) => {
        if (popped.includes(i)) return;
        roadPop();
        setPopped((p) => [...p, i]);
    };

    const nextLevel = () => {
        stopWalk();
        if (level + 1 >= MAZE_LEVELS.length) { setPhase('done'); return; }
        setLevel(level + 1);
        restart();
    };

    const playAgain = () => {
        setLevel(0);
        restart();
    };

    const choose = (key: string) => {
        if (phase !== 'play') return;
        const ent = MAZE_ENTS.find((e) => e.key === key);
        if (!ent) return;
        const { path, won } = mazeRoute(L.grid, ent.ir, ent.ic);
        if (!path.length) return;
        setPick(key);
        setToast('');
        setTrail([]);
        setPhase('walk');
        setBall({ x: mazeX(ent.c), y: mazeY(ent.r) });
        const gap = Math.max(36, Math.min(92, 3000 / path.length));
        let i = 0;
        stepRef.current = window.setInterval(() => {
            const [r, c] = path[i];
            setBall({ x: mazeX(c), y: mazeY(r) });
            setTrail((t) => [...t, `${r},${c}`]);
            i += 1;
            if (i < path.length) return;
            stopWalk();
            if (won) {
                roadCheer();
                window.setTimeout(() => setPhase('win'), 320);
            } else {
                roadCrash();
                setToast('جرّب تاني');
                window.setTimeout(restart, 1300);
            }
        }, gap);
    };

    const won = phase === 'win';

    return (
        <Shell>
            {(!player || editName) && <NameSheet initial={player} onSave={(n) => { save(n); setEditName(false); }} />}
            <GameBar />
            <nav className="store-crumb" aria-label="مسار"><Link to="/">الرئيسية</Link><span>‹</span><Link to="/experiences">الألعاب</Link><span>‹</span><span>المتاهة</span></nav>
            <h1 className="store-title">لعبة المتاهة</h1>
            <p className="store-lead">خمس مراحل، كل مرحلة تلات مداخل وطريق واحد بس بيوصل للقطعة. اختار المدخل الصح.</p>
            {player && !editName && (
                <p className="exp-hello">أهلاً يا {player}<button type="button" className="exp-hello-edit" onClick={() => setEditName(true)}>تغيير الاسم</button></p>
            )}

            {phase === 'done' ? (
                <section className="maze-done">
                    <p className="maze-done-emoji" aria-hidden="true">
                        <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3.2l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.7l6.1-.9z" /></svg>
                    </p>
                    <h2 className="maze-done-h">مبروك يا {player || 'صديقنا'}!</h2>
                    <p className="maze-done-sub">وصلت للخمس قطع كلهم. المتاهة خلصت.</p>
                    <div className="maze-done-grid">
                        {MAZE_LEVELS.map((l) => (
                            <div key={l.code} className="maze-done-item">
                                <img src={l.img} alt={l.item} />
                                <span className="maze-done-cat">{l.cat}</span>
                                <span className="maze-done-code">{l.code}</span>
                            </div>
                        ))}
                    </div>
                    <div className="maze-done-actions">
                        <button type="button" className="store-btn store-btn-gold" onClick={playAgain}>العب من الأول</button>
                        <Link className="store-btn store-btn-ghost" to="/experiences">شوف الألعاب التانية</Link>
                    </div>
                </section>
            ) : (
                <section className="maze-card">
                    <div className="maze-head">
                        <span className="maze-step">المرحلة {arabicNum(level + 1)} من {arabicNum(MAZE_LEVELS.length)}</span>
                        <span className="maze-cat">{L.cat}</span>
                    </div>
                    <div className="maze-dots" aria-hidden="true">
                        {MAZE_LEVELS.map((l, i) => (
                            <span key={l.code} className={`maze-dot${i < level ? ' is-done' : ''}${i === level ? ' is-on' : ''}`} />
                        ))}
                    </div>

                    {won ? (
                        <div className="maze-win">
                            <div className="maze-balloons" aria-hidden="true">
                                {MAZE_BALLOONS.map((b, i) => (
                                    <button
                                        key={i}
                                        type="button"
                                        className={`maze-balloon${popped.includes(i) ? ' is-pop' : ''}`}
                                        style={{ left: `${b.l}%`, top: `${b.t}%`, ['--c' as any]: b.c, animationDelay: `${b.d}s` }}
                                        onClick={() => popBalloon(i)}
                                        aria-label="فرقع البالونة"
                                    />
                                ))}
                            </div>
                            <p className="maze-win-emoji" aria-hidden="true">
                                <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9.2" /><path d="M7.8 12.4l2.9 2.9 5.6-6.2" /></svg>
                            </p>
                            <p className="maze-win-h">وصلت للقطعة!</p>
                            <img className="maze-win-img" src={L.img} alt={L.item} />
                            <p className="maze-win-name">{L.item}</p>
                            <p className="maze-win-code">{L.code}</p>
                            <button type="button" className="store-btn store-btn-gold" onClick={nextLevel}>
                                {level + 1 >= MAZE_LEVELS.length ? 'الخلاص' : 'المرحلة اللي بعدها'}
                            </button>
                        </div>
                    ) : (
                        <>
                            <svg className="maze-svg" viewBox={`0 0 ${MAZE_SIZE} ${MAZE_SIZE}`} role="img" aria-label={`متاهة المرحلة ${arabicNum(level + 1)}`}>
                                <defs>
                                    <clipPath id="maze-goal-clip">
                                        <rect x={MAZE_PAD + 7 * MAZE_CELL + 5} y={MAZE_PAD + 7 * MAZE_CELL + 5} width={5 * MAZE_CELL - 10} height={5 * MAZE_CELL - 10} rx="12" />
                                    </clipPath>
                                </defs>
                                <rect className="maze-board" x="0" y="0" width={MAZE_SIZE} height={MAZE_SIZE} rx="20" />
                                {L.grid.map((row, r) => row.split('').map((ch, c) => {
                                    if (ch !== '.') return null;
                                    const box = mazeCellRect(L.grid, r, c);
                                    return <rect key={`o${r}-${c}`} className="maze-open" x={box.x} y={box.y} width={box.width} height={box.height} />;
                                }))}
                                {trail.map((k, i) => {
                                    const [r, c] = k.split(',').map(Number);
                                    const box = mazeCellRect(L.grid, r, c);
                                    return <rect key={`t${i}`} className="maze-trail" x={box.x} y={box.y} width={box.width} height={box.height} />;
                                })}
                                <rect className="maze-goal-ring" x={MAZE_PAD + 7 * MAZE_CELL + 3} y={MAZE_PAD + 7 * MAZE_CELL + 3} width={5 * MAZE_CELL - 6} height={5 * MAZE_CELL - 6} rx="14" />
                                <image href={L.img} x={MAZE_PAD + 7 * MAZE_CELL + 5} y={MAZE_PAD + 7 * MAZE_CELL + 5} width={5 * MAZE_CELL - 10} height={5 * MAZE_CELL - 10} preserveAspectRatio="xMidYMid slice" clipPath="url(#maze-goal-clip)" />
                                {MAZE_ENTS.map((e) => (
                                    <g key={e.key} className={`maze-chip${pick === e.key ? ' is-pick' : ''}`}>
                                        <circle cx={mazeX(e.c)} cy={mazeY(e.r)} r="13" />
                                        <text x={mazeX(e.c)} y={mazeY(e.r) + 1}>{e.key}</text>
                                    </g>
                                ))}
                                {ball && <circle className="maze-ball" cx={ball.x} cy={ball.y} r="7.5" />}
                            </svg>
                            <p className="maze-hint">دوس على المدخل اللي توصلك للقطعة</p>
                            <div className="maze-keys">
                                {MAZE_ENTS.map((e) => (
                                    <button key={e.key} type="button" className="maze-key" onClick={() => choose(e.key)} disabled={phase !== 'play'} aria-label={`مدخل ${e.key}`}>{e.key}</button>
                                ))}
                            </div>
                            {toast && (
                                <div className="maze-sad" role="status">
                                    <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <circle cx="12" cy="12" r="9.2" />
                                        <circle cx="9" cy="10.6" r="0.95" fill="currentColor" stroke="none" />
                                        <circle cx="15" cy="10.6" r="0.95" fill="currentColor" stroke="none" />
                                        <path d="M7.6 15.6c1.1-1.5 2.6-2.3 4.4-2.3s3.3.8 4.4 2.3" />
                                        <path d="M6.9 12.6c-.6 1.3-.6 2.2.2 2.9" />
                                        <path d="M17.1 12.6c.6 1.3.6 2.2-.2 2.9" />
                                    </svg>
                                    <span>{toast}</span>
                                </div>
                            )}
                        </>
                    )}
                </section>
            )}
        </Shell>
    );
}

/* ---------- صمم ذوقك ---------- */
const codeOf = (p: any) => {
    const m = String(p && p.name ? p.name : '').match(/MOS\s*\d+[A-Z]?/i);
    return m ? m[0].replace(/\s+/g, '') : String(p && p.id ? p.id : '').toUpperCase();
};

// العميل بيختار الغرفة ولون الحيطة ولون الأثاث، والتصميمات المقترحة بتتغير على طول
// من منتجات المتجر نفسها (بالاسم واللون)، ومفيش أي حاجة مخترعة.
const TASTE_WOODS = [
    { name: 'زان', hex: '#c9a06a', words: ['زان'], require: [] as string[], desc: 'زان طبيعي — الأصلب والأشهر في الموبيليا' },
    { name: 'جوز', hex: '#6b4526', words: ['جوز'], require: [] as string[], desc: 'جوز داكن فخم، حلو مع الدهبي والكريمي' },
    { name: 'بلوط', hex: '#b58a52', words: ['بلوط'], require: [] as string[], desc: 'بلوط فاتح بعروق واضحة، مودرن وهادي' },
    { name: 'فاتح', hex: '#d3b489', words: ['فاتح'], require: ['خشب'], desc: 'خشب فاتح — بيفتح الغرفة ويوسّعها' },
];

const TASTE_PAINTS = [
    { name: 'لاكيه لامع', key: 'لامع', sheen: 0.42, desc: 'لمعة عالية وسهل التنضيف' },
    { name: 'لاكيه مطفي', key: 'مطفي', sheen: 0.1, desc: 'مطفي هادي وشيك' },
    { name: 'دوكو', key: 'دوكو', sheen: 0.26, desc: 'دوكو أملس بلون واحد' },
    { name: 'لاكيه طبيعي', key: 'لاكيه', sheen: 0.18, desc: 'لمسة طبيعية بعروق الخشب باينة' },
];

const TASTE_WALL_PICK = [
    { name: 'أبيض', hex: '#f2efe9' },
    { name: 'بيج', hex: '#e3d8c6' },
    { name: 'كافيه', hex: '#b79b7d' },
    { name: 'بني', hex: '#7a5a42' },
    { name: 'رمادي', hex: '#9b9b98' },
    { name: 'زيتي', hex: '#6d7d68' },
];

const TASTE_ROOMS4 = [
    { id: '722', name: 'نوم' },
    { id: '723', name: 'أطفال' },
    { id: '725', name: 'انتريه' },
    { id: '724', name: 'ركنة' },
    { id: '730', name: 'صالون' },
    { id: '721', name: 'سفرة' },
];

const TASTE_UPHOLSTERY = [
    { name: 'بدون تنجيد', words: [] as string[], desc: 'خشب صافي من غير قماش' },
    { name: 'ظهور منجّدة', words: ['منجد', 'منجّد'], desc: 'ظهر السرير منجّد قماش' },
    { name: 'تنجيد كامل', words: ['تنجيد', 'مخمل', 'قماش'], desc: 'تنجيد في الظهر والحيطان' },
    { name: 'تنجيد جلد', words: ['جلد'], desc: 'جلد طبيعي أو صناعي' },
];

type TasteWood = typeof TASTE_WOODS[number];
type TastePaint = typeof TASTE_PAINTS[number];

// الاختيار بيرتّب النتايج: الموديل اللي بيطابق الخشب/الدهان/التنجيد بيطلع الأول،
// ولو الغرفة مفيهاش المطابقة دي بنعرض أقرب موديلات من نفس الغرفة بدل ما الصفحة تفضل فاضية.
function tasteScore2(p: any, wood: TasteWood, paint: TastePaint, uph: typeof TASTE_UPHOLSTERY[number]) {
    const name = String(p.name || '');
    const text = `${name} ${String(p.short || '')} ${String(p.long || '')}`;
    let sc = 1;
    const woodOk = wood.require.every((w) => text.includes(w)) && wood.words.some((w) => text.includes(w));
    if (woodOk) sc += 8;
    if (name.includes(wood.name)) sc += 3;
    if (text.includes(paint.key)) sc += 4;
    if (uph.words.length && uph.words.some((w) => text.includes(w))) sc += 6;
    return sc;
}

// مطابقة الموديل المعروض للمواصفات: بنقول للعميل بالظبط لو فيه فرق.
function tasteMatch(p: any, wood: TasteWood, paint: TastePaint, uph: typeof TASTE_UPHOLSTERY[number], isUph: boolean) {
    const name = String(p.name || '');
    const text = `${name} ${String(p.short || '')} ${String(p.long || '')}`;
    const woodOk = wood.require.every((w) => text.includes(w)) && wood.words.some((w) => text.includes(w));
    const paintOk = text.includes(paint.key);
    const uphOk = !isUph || !uph.words.length ? true : uph.words.some((w) => text.includes(w));
    return { wood: woodOk, paint: paintOk, uph: uphOk };
}

function TastePage() {
    usePageMeta({
        title: `صمم ذوقك | ${SITE_NAME}`,
        description: 'اختار نوع الخشب ولون الغرفة ونوع الدهان، وشوف تصميمات مقترحة من المتجر على ذوقك.',
        image: phHero,
    });
    const [wood, setWood] = useState(0);
    const [wall, setWall] = useState(1);
    const [paint, setPaint] = useState(0);
    const [room, setRoom] = useState(0);
    const [uph, setUph] = useState(0);

    const woodC = TASTE_WOODS[wood];
    const paintC = TASTE_PAINTS[paint];
    const wallC = TASTE_WALL_PICK[wall];
    const roomC = TASTE_ROOMS4[room];
    const uphC = TASTE_UPHOLSTERY[uph];
    const isUph = roomC.id === '722' || roomC.id === '723';

    const picks = useMemo(() => {
        const num = (p: any) => Number(String(p.id).replace(/\D/g, ''));
        const pool = products.filter((p) => String(p.categoryId) === roomC.id);
        return pool
            .map((p) => ({ p, sc: tasteScore2(p, woodC, paintC, isUph ? uphC : TASTE_UPHOLSTERY[0]) }))
            .sort((a, b) => b.sc - a.sc || num(b.p) - num(a.p))
            .slice(0, 9)
            .map((x) => x.p);
    }, [woodC, paintC, roomC.id, isUph, uphC]);

    const hero = picks[0];
    const heroMatch = hero ? tasteMatch(hero, woodC, paintC, uphC, isUph) : null;
    const gaps: string[] = heroMatch ? [
        !heroMatch.wood ? `مش مكتوب إنه خشب ${woodC.name}` : '',
        !heroMatch.paint ? `نوع الدهان (${paintC.name}) مش موضّح` : '',
        !heroMatch.uph ? `${uphC.name} مش موضّح` : '',
    ].filter(Boolean) : [];
    const uphPart = isUph && uphC.words.length ? `، ${uphC.name}` : '';
    const waHref = `https://wa.me/${store.whatsapp}?text=${encodeURIComponent(`السلام عليكم، صممت ذوقي في المتجر: ${roomC.name} خشب ${woodC.name}، حيطة ${wallC.name}، دهان ${paintC.name}${uphPart}. عايز أعرف التفاصيل`)}`;

    return (
        <Shell>
            <GameBar />
            <nav className="store-crumb" aria-label="مسار"><Link to="/">الرئيسية</Link><span>‹</span><Link to="/experiences">تجارب المتجر</Link><span>‹</span><span>صمم ذوقك</span></nav>
            <div className="taste-head">
                <h1 className="store-title">صمم ذوقك</h1>
                <p className="store-lead">اختار نوع الخشب، ولون الغرفة، ونوع الدهان… والتصميمات بتتغير معاك على طول.</p>
            </div>

            <section className="taste-step">
                <p className="taste-step-n">١ · نوع الغرفة</p>
                <div className="taste-rooms4">
                    {TASTE_ROOMS4.map((r, i) => (
                        <button key={r.id} type="button" className={`taste-room4${room === i ? ' is-on' : ''}`} onClick={() => setRoom(i)} aria-pressed={room === i}>{r.name}</button>
                    ))}
                </div>
            </section>
            <section className="taste-step">
                <p className="taste-step-n">٢ · نوع الخشب</p>
                <div className="taste-woods">
                    {TASTE_WOODS.map((w, i) => (
                        <button key={w.name} type="button" className={`taste-wood${wood === i ? ' is-on' : ''}`} onClick={() => setWood(i)} aria-pressed={wood === i}>
                            <span className="taste-wood-chip" style={{ background: `linear-gradient(140deg, ${w.hex}, rgba(0,0,0,0.35))` }} aria-hidden="true" />
                            <span className="taste-wood-nm">خشب {w.name}</span>
                            <span className="taste-wood-ds">{w.desc}</span>
                        </button>
                    ))}
                </div>
            </section>

            <section className="taste-step">
                <p className="taste-step-n">٣ · لون الغرفة</p>
                <div className="taste-swatches">
                    {TASTE_WALL_PICK.map((w, i) => (
                        <button key={w.name} type="button" className={`taste-swatch${wall === i ? ' is-on' : ''}`} onClick={() => setWall(i)} aria-pressed={wall === i}>
                            <span className="taste-swatch-dot" style={{ background: w.hex }} />
                            <span className="taste-swatch-nm">{w.name}</span>
                        </button>
                    ))}
                </div>
            </section>

            <section className="taste-step">
                <p className="taste-step-n">٤ · نوع الدهان</p>
                <div className="taste-paints">
                    {TASTE_PAINTS.map((p, i) => (
                        <button key={p.name} type="button" className={`taste-paint${paint === i ? ' is-on' : ''}`} onClick={() => setPaint(i)} aria-pressed={paint === i}>
                            <span className="taste-paint-chip" style={{ background: `linear-gradient(140deg, ${woodC.hex}, rgba(0,0,0,${0.5 - p.sheen}))`, boxShadow: `inset 0 0 ${Math.round(p.sheen * 40)}px rgba(255,255,255,${p.sheen})` }} aria-hidden="true" />
                            <span className="taste-paint-nm">{p.name}</span>
                            <span className="taste-paint-ds">{p.desc}</span>
                        </button>
                    ))}
                </div>
            </section>


            {isUph && (
                <section className="taste-step">
                    <p className="taste-step-n">٥ · التنجيد</p>
                    <div className="taste-paints">
                        {TASTE_UPHOLSTERY.map((u, i) => (
                            <button key={u.name} type="button" className={`taste-paint${uph === i ? ' is-on' : ''}`} onClick={() => setUph(i)} aria-pressed={uph === i}>
                                <span className="taste-uph-nm">{u.name}</span>
                                <span className="taste-paint-ds">{u.desc}</span>
                            </button>
                        ))}
                    </div>
                </section>
            )}

            {hero && (
                <section className="taste-result">
                    <div className="taste-preview" style={{ background: wallC.hex }}>
                        <span className="taste-floor" aria-hidden="true" />
                        <div className="taste-frame">
                            <img src={hero.image} alt={hero.name} />
                            <span className="taste-sheen" style={{ opacity: paintC.sheen }} aria-hidden="true" />
                        </div>
                        <div className="taste-tags">
                            <span><i className="taste-dot" style={{ background: woodC.hex }} aria-hidden="true" />خشب {woodC.name}</span>
                            <span><i className="taste-dot" style={{ background: wallC.hex }} aria-hidden="true" />حيطة {wallC.name}</span>
                            <span><i className="taste-dot" style={{ background: woodC.hex }} aria-hidden="true" />{paintC.name}</span>
                            {isUph && uphC.words.length > 0 && <span>{uphC.name}</span>}
                        </div>
                    </div>
                    {heroMatch && gaps.length === 0 && (
                        <p className="taste-exact">الموديل ده مطابق لاختيارك: {roomC.name} + خشب {woodC.name} + {paintC.name}{isUph && uphC.words.length ? ` + ${uphC.name}` : ''}.</p>
                    )}
                    {gaps.length > 0 && (
                        <p className="taste-diff">
                            أقرب موديل متاح في {roomC.name}، بس مش مطابق ١٠٠٪: {gaps.join('، و')}. كلمنا ونعمله لك بنفس المواصفات.
                        </p>
                    )}
                    <p className="taste-note">المقاسات والتفاصيل والسعر بنأكدهم لك من الواتس.</p>
                    <div className="taste-actions">
                        <Link to={`/product/${hero.id}`} className="store-btn store-btn-gold">شوف الموديل {codeOf(hero)}</Link>
                        <a className="store-btn store-btn-ghost" href={waHref} target="_blank" rel="noopener noreferrer">عايز التصميم ده؟ كلمنا</a>
                    </div>
                </section>
            )}

            <h2 className="store-sec-title store-exp-h2">تصميمات مقترحة</h2>
            <p className="store-sec-sub store-exp-h2sub">من {roomC.name} — الأقرب لخشب {woodC.name} ودهان {paintC.name}{isUph && uphC.words.length ? ` و${uphC.name}` : ''}.</p>
            <div className="taste-grid">
                {picks.map((p) => (
                    <Link key={p.id} to={`/product/${p.id}`} className="taste-card">
                        <img src={p.image} alt={p.name} />
                        <span className="taste-card-nm">{p.name}</span>
                    </Link>
                ))}
            </div>
            {!picks.length && <p className="taste-note">مفيش موديلات في الغرفة دي لسه.</p>}
        </Shell>
    );
}

/* ---------- app ---------- */

// التنقّل جوّه الموقع بيفضل واقف عند نفس مكان السكرول، فلما تدوس على صورة موديل بتفتح الصفحة
// في نصّها. الكومبوننت ده بيرجّع الصفحة لأولها مع كل صفحة جديدة.
function ScrollToTop() {
    const { pathname } = useLocation();
    React.useEffect(() => {
        const toTop = () => {
            const el = document.querySelector('.store-page') as HTMLElement | null;
            (el ?? document.body).scrollIntoView({ block: 'start' });
            window.scrollTo(0, 0);
        };
        toTop();
        // الصفحة بتطول وتقصر بعد ما الصور تتحمّل، فبنعيد المحاولة كام مرة عشان ما نرجعش لتحت تاني
        const timers = [120, 320, 700, 1200].map((ms) => window.setTimeout(toTop, ms));
        return () => timers.forEach((t) => window.clearTimeout(t));
    }, [pathname]);
    return null;
}

export function App() {
    return (
        <div className="store" dir="rtl" lang="ar">
            <SeasonLayer />
            <CartProvider>
            <ScrollToTop />
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/categories" element={<Categories />} />
                {categories.map((c) => <Route key={c.id} path={`/category/${c.id}`} element={<CategoryPage cat={c} />} />)}
                {products.map((p) => <Route key={p.id} path={`/product/${p.id}`} element={<ProductPage product={p} />} />)}
                <Route path="/product" element={<ProductPage product={products[0]} />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/wishlist" element={<WishlistPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/game" element={<GamePage />} />
                <Route path="/quiz" element={<GamePage />} />
                <Route path="/experiences" element={<ExperiencesPage />} />
                <Route path="/experiences/differences" element={<DifferencesPage />} />
                <Route path="/experiences/differences5" element={<FiveThingsPage />} />
                <Route path="/experiences/maze" element={<MazePage />} />
                <Route path="/experiences/room3d" element={
                    <Shell>
                        <GameBar />
                        <Suspense fallback={<p className="store-lead diff-loading">بنجهّز الغرفة…</p>}>
                            <Room3DLazy />
                        </Suspense>
                    </Shell>
                } />
                <Route path="/experiences/guessroom" element={
                    <Shell>
                        <GameBar />
                        <Suspense fallback={<p className="store-lead diff-loading">بنجهّز الصور…</p>}>
                            <GuessRoomLazy />
                        </Suspense>
                    </Shell>
                } />
                <Route path="/experiences/factory" element={
                    <Shell>
                        <GameBar game={9} />
                        <Suspense fallback={<p className="store-lead diff-loading">بنجهّز الجولة…</p>}>
                            <FactoryTourLazy />
                        </Suspense>
                    </Shell>
                } />
                <Route path="/experiences/profile" element={
                    <Shell>
                        <GameBar />
                        <Suspense fallback={<p className="store-lead diff-loading">بنجهّز الأسئلة…</p>}>
                            <ProfileLazy />
                        </Suspense>
                    </Shell>
                } />
                <Route path="/experiences/tour" element={<TourPage />} />
                <Route path="/experiences/taste" element={<TastePage />} />
                {/* أداة المقاسات صفحة ثابتة برّه الواجهة: أي وصول داخلي لـ /size بنحوّله عليها */}
                <Route path="/size" element={<SizeToolRedirect />} />
                <Route path="/size/*" element={<SizeToolRedirect />} />
                {/* موديل مش موجود، وأي لينك تاني مالوش صفحة */}
                <Route path="/product/*" element={<NotFoundPage product />} />
                <Route path="*" element={<NotFoundPage />} />
            </Routes>
            </CartProvider>
        </div>
    );
}
