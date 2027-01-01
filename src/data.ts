// بيانات حيّة: main.tsx بيجيب products.json قبل ما يحمّل التطبيق ويحطّه هنا.
// لو موجود بنستخدمه بدل النسخة المتجمّعة في الكود، فإضافة منتج من لوحة التحكم
// بتظهر على الموقع من غير أي إعادة بناء.
const LIVE: any = (globalThis as any).__STORE_DATA__ || null;

const kitchen = '/photos/product-kitchen.webp';
const phSalon = '/photos/p1-salon.jpg';
const phDining = '/photos/p3-dining.jpg';
const phTv = '/photos/p5-tvunit.jpg';
const k01 = '/photos/kitchen/k01.jpg';
const k02 = '/photos/kitchen/k02.jpg';
const k03 = '/photos/kitchen/k03.jpg';
const k04 = '/photos/kitchen/k04.jpg';
const k05 = '/photos/kitchen/k05.jpg';
const k06 = '/photos/kitchen/k06.jpg';
const k07 = '/photos/kitchen/k07.jpg';
const k08 = '/photos/kitchen/k08.jpg';
const k09 = '/photos/kitchen/k09.jpg';
const k10 = '/photos/kitchen/k10.jpg';
const k11 = '/photos/kitchen/k11.jpg';
const k12 = '/photos/kitchen/k12.jpg';
const k13 = '/photos/kitchen/k13.jpg';
const k14 = '/photos/kitchen/k14.jpg';
const k15 = '/photos/kitchen/k15.jpg';
const k16 = '/photos/kitchen/k16.jpg';
const k17 = '/photos/kitchen/k17.jpg';
const k18 = '/photos/kitchen/k18.jpg';
const k19 = '/photos/kitchen/k19.jpg';
const k20 = '/photos/kitchen/k20.jpg';
const k21 = '/photos/kitchen/k21.jpg';
const k22 = '/photos/kitchen/k22.jpg';
const k23 = '/photos/kitchen/k23.jpg';
const k24 = '/photos/kitchen/k24.jpg';
const k25 = '/photos/kitchen/k25.jpg';
const k26 = '/photos/kitchen/k26.jpg';
const k27 = '/photos/kitchen/k27.jpg';
const k28 = '/photos/kitchen/k28.jpg';
const k29 = '/photos/kitchen/k29.jpg';
const k30 = '/photos/kitchen/k30.jpg';
const k31 = '/photos/kitchen/k31.jpg';
const k32 = '/photos/kitchen/k32.jpg';
const k33 = '/photos/kitchen/k33.jpg';
const k34 = '/photos/kitchen/k34.jpg';
const m01 = '/photos/desk/m01.jpg';
const m02 = '/photos/desk/m02.jpg';
const m03 = '/photos/desk/m03.jpg';
const m04 = '/photos/desk/m04.jpg';
const m05 = '/photos/desk/m05.jpg';
const m06 = '/photos/desk/m06.jpg';
const m07 = '/photos/desk/m07.jpg';
const m08 = '/photos/desk/m08.jpg';


// فيديو قصير لكل موديل: زوم هادي على نفس الصورة، ٦ ثواني، بدون صوت.
const k01c = '/photos/clips/k01.mp4';
const k02c = '/photos/clips/k02.mp4';
const k03c = '/photos/clips/k03.mp4';
const k04c = '/photos/clips/k04.mp4';
const k05c = '/photos/clips/k05.mp4';
const k06c = '/photos/clips/k06.mp4';
const k07c = '/photos/clips/k07.mp4';
const k08c = '/photos/clips/k08.mp4';
const k09c = '/photos/clips/k09.mp4';
const k10c = '/photos/clips/k10.mp4';
const k11c = '/photos/clips/k11.mp4';
const k12c = '/photos/clips/k12.mp4';
const k13c = '/photos/clips/k13.mp4';
const k14c = '/photos/clips/k14.mp4';
const k15c = '/photos/clips/k15.mp4';
const k16c = '/photos/clips/k16.mp4';
const k17c = '/photos/clips/k17.mp4';
const k18c = '/photos/clips/k18.mp4';
const k19c = '/photos/clips/k19.mp4';
const k20c = '/photos/clips/k20.mp4';
const k21c = '/photos/clips/k21.mp4';
const k22c = '/photos/clips/k22.mp4';
const k23c = '/photos/clips/k23.mp4';
const k24c = '/photos/clips/k24.mp4';
const k25c = '/photos/clips/k25.mp4';
const k26c = '/photos/clips/k26.mp4';
const k27c = '/photos/clips/k27.mp4';
const k28c = '/photos/clips/k28.mp4';
const k29c = '/photos/clips/k29.mp4';
const k30c = '/photos/clips/k30.mp4';
const k31c = '/photos/clips/k31.mp4';
const k32c = '/photos/clips/k32.mp4';
const k33c = '/photos/clips/k33.mp4';
const k34c = '/photos/clips/k34.mp4';
const a01 = '/photos/salon/a01.jpg';
const a02 = '/photos/salon/a02.jpg';
const a03 = '/photos/salon/a03.jpg';
const a04 = '/photos/salon/a04.jpg';
const a05 = '/photos/salon/a05.jpg';
const a06 = '/photos/salon/a06.jpg';
const a07 = '/photos/salon/a07.jpg';

const d01 = '/photos/dining/d01.jpg';
const d02 = '/photos/dining/d02.jpg';
const d03 = '/photos/dining/d03.jpg';
const d04 = '/photos/dining/d04.jpg';
const d05 = '/photos/dining/d05.jpg';
const d06 = '/photos/dining/d06.jpg';
const d07 = '/photos/dining/d07.jpg';
const d08 = '/photos/dining/d08.jpg';
const d09 = '/photos/dining/d09.jpg';
const d10 = '/photos/dining/d10.jpg';

const u01 = '/photos/storage/u01.jpg';
const u02 = '/photos/storage/u02.jpg';

const n01 = '/photos/kids/n01.jpg';
const r01 = '/photos/corner/r01.jpg';
const r02 = '/photos/corner/r02.jpg';
const r03 = '/photos/corner/r03.jpg';
const r04 = '/photos/corner/r04.jpg';
const r05 = '/photos/corner/r05.jpg';
const r06 = '/photos/corner/r06.jpg';
const r07 = '/photos/corner/r07.jpg';
const r08 = '/photos/corner/r08.jpg';
const r09 = '/photos/corner/r09.jpg';
const r10 = '/photos/corner/r10.jpg';
const b01 = '/photos/bedroom/b01.jpg';
const b02 = '/photos/bedroom/b02.jpg';
const b03 = '/photos/bedroom/b03.jpg';
const b04 = '/photos/bedroom/b04.jpg';
const b05 = '/photos/bedroom/b05.jpg';
const b06 = '/photos/bedroom/b06.jpg';
const b07 = '/photos/bedroom/b07.jpg';

const kitchenClips = [
    k01c,
    k02c,
    k03c,
    k04c,
    k05c,
    k06c,
    k07c,
    k08c,
    k09c,
    k10c,
    k11c,
    k12c,
    k13c,
    k14c,
    k15c,
    k16c,
    k17c,
    k18c,
    k19c,
    k20c,
    k21c,
    k22c,
    k23c,
    k24c,
    k25c,
    k26c,
    k27c,
    k28c,
    k29c,
    k30c,
    k31c,
    k32c,
    k33c,
    k34c,
];

const s01c = '/photos/clips/s01.mp4';
const s02c = '/photos/clips/s02.mp4';
const s03c = '/photos/clips/s03.mp4';
const s04c = '/photos/clips/s04.mp4';
const s05c = '/photos/clips/s05.mp4';
const s06c = '/photos/clips/s06.mp4';
const s07c = '/photos/clips/s07.mp4';
const d01c = '/photos/clips/d01.mp4';
const d02c = '/photos/clips/d02.mp4';
const d03c = '/photos/clips/d03.mp4';
const d04c = '/photos/clips/d04.mp4';
const d05c = '/photos/clips/d05.mp4';
const d06c = '/photos/clips/d06.mp4';
const d07c = '/photos/clips/d07.mp4';
const d08c = '/photos/clips/d08.mp4';
const d09c = '/photos/clips/d09.mp4';
const d10c = '/photos/clips/d10.mp4';
const u01c = '/photos/clips/u01.mp4';
const u02c = '/photos/clips/u02.mp4';
const n01c = '/photos/clips/n01.mp4';
const r01c = '/photos/clips/r01.mp4';
const r02c = '/photos/clips/r02.mp4';
const r03c = '/photos/clips/r03.mp4';
const r04c = '/photos/clips/r04.mp4';
const r05c = '/photos/clips/r05.mp4';
const r06c = '/photos/clips/r06.mp4';
const r07c = '/photos/clips/r07.mp4';
const r08c = '/photos/clips/r08.mp4';
const r09c = '/photos/clips/r09.mp4';
const r10c = '/photos/clips/r10.mp4';
const b01c = '/photos/clips/b01.mp4';
const b02c = '/photos/clips/b02.mp4';
const b03c = '/photos/clips/b03.mp4';
const b04c = '/photos/clips/b04.mp4';
const b05c = '/photos/clips/b05.mp4';
const b06c = '/photos/clips/b06.mp4';
const b07c = '/photos/clips/b07.mp4';
const m01c = '/photos/clips/m01.mp4';
const m02c = '/photos/clips/m02.mp4';
const m03c = '/photos/clips/m03.mp4';
const m04c = '/photos/clips/m04.mp4';
const m05c = '/photos/clips/m05.mp4';
const m06c = '/photos/clips/m06.mp4';
const m07c = '/photos/clips/m07.mp4';
const m08c = '/photos/clips/m08.mp4';

const storageClips = [u01c, u02c];
const kidsClips = [n01c];
const cornerClips = [r01c, r02c, r03c, r04c, r05c, r06c, r07c, r08c, r09c, r10c];
const bedroomClips = [b01c, b02c, b03c, b04c, b05c, b06c, b07c];
const deskClips = [m01c, m02c, m03c, m04c, m05c, m06c, m07c, m08c];

const diningClips = [
    d01c,
    d02c,
    d03c,
    d04c,
    d05c,
    d06c,
    d07c,
    d08c,
    d09c,
    d10c,
];

const salonClips = [
    s01c,
    s02c,
    s03c,
    s04c,
    s05c,
    s06c,
    s07c,
];

const defaultStore = {
    name: 'موبيليات المصطفى',
    tagline: 'احلم وعلينا التنفيذ',
    address: 'المنطقه الصناعيه بالمنيا الجديده',
    // لينك الفيسبوك اللي بعته، متحوّل لعنوان الصفحة الأصلي بعد ما اتأكد إنه نفس الصفحة.
    facebook: 'https://www.facebook.com/100064191845307/',
    copyright: '© 2026 موبيليات المصطفى',
    // رقم واتساب المتجر (01099146879) — متخزّن هنا ومش بيتولّد منه أي لينك في نسخة المعاينة دي
    whatsapp: '201099146879',
    // لينك واتساب المتجر، بيتستخدم في زرار واحد بس تحت الصفحة (باقي الأزرار لسه مقفولة).
    whatsappLink: 'https://wa.me/201099146879',
    // سطر النبذة في صفحة «عن المتجر» بكلامها.
    aboutText: 'دقة التفاصيل تعكس مهارة أيدٍ محترفة، لنقدم جودة تُرى وتدوم.',
    // العنوان اللي بعته صاحب المصنع. اللوكيشن بالظبط لسه، فبنبحث بالعنوان.
    mapQuery: 'المنطقة الصناعية، المنيا الجديدة، المنيا، مصر',
    // لينك الورشة على خرايط جوجل اللي بعته (ورشة موبليات المصطفى، المطاهره القبلية، أبيوها، المنيا).
    // اتأكدنا إنه بيفتح على نفس المكان قبل ما يتحط.
    mapPlaceUrl: 'https://maps.app.goo.gl/DfcsK3iZh7PDeXZH9',
    // العنوانين: المصنع والورشة — الاتنين صح (قالت إنهم فرعين)، والورشة هي نفس المكان
    // اللي على خرائط جوجل باسم «ورشة موبليات المصطفي».
    factoryAddress: 'المنطقة الصناعية، المنيا الجديدة، المنيا',
    workshopAddress: 'المطاهرة القبلية، أبو قرقاص، المنيا',
    phoneDisplay: '01099146879',
    url: 'https://files.instinct.com/bxkpejqpxwmt',
    facebookShare: 'https://www.facebook.com/share/19peh5WdTj/',
};

export const store: typeof defaultStore = LIVE && LIVE.store ? { ...defaultStore, ...LIVE.store } : defaultStore;

// الخريطة: صورة خريطة جاهزة من OpenStreetMap (مش iframe، لأن الـ embed بيتمنع في الصفحة المستضافة).
// عشان تغيّر اللوكيشن، غيّر الإحداثيات دي وشغّل make_map.py تاني.
export const mapPoint = { lat: 28.0850987, lon: 30.8185382 };
export const mapDirectionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.mapQuery)}`;

// الواتساب مقفول في نسخة المعاينة دي: الرقم متخزّن فوق بس، ومفيش أي لينك بيتولّد منه.
// لما المتجر يخلص، الأزرار ترجع تفتح الشات بالرسالة الجاهزة.
// كل أزرار الواتساب في الموقع اتفعّلت على رقم المتجر بناءً على طلبها.
export const whatsappReady = true;

// order: رقم الترتيب اليدوي من اللوحة (اختياري — أصغر رقم يطلع الأول). لو فاضي، الترتيب هو ترتيب اللستة.
// autoImage: صورة القسم تتغير لوحدها كل ٣ أيام (الافتراضي). لو اتقفلت، الصورة اللي مختارها تفضل ثابتة.
export type Category = { id: string; name: string; count: number; image: string; order?: number | null; autoImage?: boolean | string };

// صورة كل قسم: موديل واضح ومضوء من شغلها، بيتقرأ كإنه أوضة القسم على الموبايل.
const defaultCategories: Category[] = [
    { id: '720', name: 'مطبخ', count: 1, image: k03 },
    { id: '721', name: 'سفره', count: 0, image: d03 },
    { id: '722', name: 'نوم', count: 0, image: b02 },
    { id: '730', name: 'صالون', count: 0, image: '/photos/salon/a57.jpg' },
    { id: '723', name: 'نوم اطفال', count: 0, image: n01 },
    { id: '724', name: 'ركنه', count: 0, image: r01 },
    { id: '725', name: 'انتريه', count: 0, image: a03 },
    { id: '727', name: 'وحدات تخزين', count: 0, image: u01 },
    { id: '728', name: 'مكتب', count: 0, image: m01 },
    { id: '729', name: 'ديكورات خشبية', count: 0, image: '/photos/decor/o01.jpg' },
    { id: '731', name: 'سفرة أطفال', count: 0, image: '/photos/dining/mos-2144.jpg' },
];

export const categories: Category[] = LIVE && Array.isArray(LIVE.categories) && LIVE.categories.length > 0 ? LIVE.categories : defaultCategories;

// أقسام الرئيسية: صفوف المنتجات اللي بتظهر في الرئيسية، بترتيبها وعنوانها وعددها.
// بتيجي من docs/home-sections.json (صفحة «أقسام الرئيسية» في اللوحة)، ولو الملف مش موجود
// بنكمل بالصفوف الثلاثة القديمة زي ما كانت.
export type HomeSection = {
    title: string;
    type: string;
    count: number;
    visible: boolean;
    order?: number | null;
    // الصور: تلقائي (الموقع يختار، بيتغير كل يوم) أو «أنا أختار» (أكواد من عندها).
    imageSource?: 'auto' | 'custom';
    codes?: string[];
    // «أنا أختار» بس: بتتغير كل يوم بين الأكواد اللي كتبتها، أو ثابتة على أول أكواد.
    rotation?: 'daily' | 'fixed';
    // الصف يتحرك لوحده (زحف أفقي) — متوقف افتراضيًا لحد ما المدير يشغّله.
    motion?: 'moving' | 'still';
};

// رقم الترتيب: الأرقام بتيجي قبل اللي من غير رقم، وكل مجموعة بترتيب اللستة جواها.
const manualOrder = (v: unknown): number | null => {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
};
const sortByManualOrder = <T extends { order?: number | null }>(list: T[]): T[] => {
    if (!list.some((x) => manualOrder(x.order) !== null)) return list;
    return list
        .map((x, i) => ({ x, i, o: manualOrder(x.order) }))
        .sort((a, b) => {
            if (a.o !== null && b.o !== null) return a.o - b.o || a.i - b.i;
            if (a.o !== null) return -1;
            if (b.o !== null) return 1;
            return a.i - b.i;
        })
        .map((r) => r.x);
};

const defaultHomeSections: HomeSection[] = [
    { title: 'منتجات مميزة', type: 'featured', count: 3, visible: true },
    { title: 'عرض اليوم', type: 'offer', count: 3, visible: true },
    { title: 'الأكثر طلبًا', type: 'best', count: 3, visible: true },
];

export const homeSections: HomeSection[] = (() => {
    const list = LIVE && Array.isArray(LIVE.homeSections) ? LIVE.homeSections : null;
    if (!list || list.length === 0) return defaultHomeSections;
    const clean = list
        .filter((x: any) => x && typeof x.title === 'string' && x.title.trim())
        .map((x: any) => ({
            title: String(x.title).trim(),
            type: String(x.type || 'featured'),
            count: Math.max(1, Math.min(12, Number(x.count) || 3)),
            visible: x.visible !== false,
            order: manualOrder(x.order),
            imageSource: x.imageSource === 'custom' ? 'custom' as const : 'auto' as const,
            codes: Array.isArray(x.codes) ? x.codes.map((c: any) => String(c || '')) : [],
            rotation: x.rotation === 'fixed' ? 'fixed' as const : 'daily' as const,
            motion: x.motion === 'moving' ? 'moving' as const : 'still' as const,
        }));
    return clean.length > 0 ? sortByManualOrder(clean) : defaultHomeSections;
})();


// صورة كل قسم بتتغير كل ٣ أيام: بنلف على موديلات القسم نفسه بس،
// ومختارين من كل قسم أحسن صوره الواضحة، عشان الغلاف يفضل يقرأ كإنه القسم.
const categoryCoverPools: Record<string, string[]> = {
    '720': [k03, k08, k01, k06],
    '721': [d03, d09, d07, d01],
    '722': [b02, b03, b07],
    '723': [n01],
    '724': [r06, r09],
    '725': [a03, a06, a01],
    '727': [u01, u02],
    '728': [m01, m06, m03],
    '729': ['/photos/decor/o01.jpg', '/photos/decor/o24.jpg', '/photos/decor/o30.jpg', '/photos/decor/o39.jpg'],
    '730': ['/photos/salon/a57.jpg', '/photos/salon/a20.jpg', '/photos/salon/a58.jpg', '/photos/salon/a22.jpg'],
};

// البول بتاع كل قسم = أحسن صوره الأول، وبعدها باقي صور موديلات القسم نفسه.
// كل قسم بياخد من صوره هو بس، فمستحيل نفس الصورة تظهر على كارت قسمين.
const coverPoolCache: Record<string, string[]> = {};

const coverPoolFor = (catId: string, fallback: string): string[] => {
    const cached = coverPoolCache[catId];
    if (cached) return cached;
    const pool: string[] = [];
    const seen = new Set<string>();
    for (const img of categoryCoverPools[catId] || []) {
        if (!img || seen.has(img)) continue;
        seen.add(img);
        pool.push(img);
    }
    for (const p of products) {
        if (p.categoryId !== catId) continue;
        const img = p.image;
        if (!img || seen.has(img) || p.fit === 'contain') continue;
        seen.add(img);
        pool.push(img);
    }
    if (pool.length === 0 && fallback) pool.push(fallback);
    coverPoolCache[catId] = pool;
    return pool;
};

export const categoryCoverForDay = (catId: string, day: number, fallback: string): string => {
    const pool = coverPoolFor(catId, fallback);
    if (pool.length === 0) return fallback;
    const step = Math.floor(day / 3);
    return pool[((step % pool.length) + pool.length) % pool.length];
};

// تواريخ تغيير صورة كل قسم (docs/categories-state.json، بيتولّد مع كل نشرة).
export type CategoryImageStamp = { image: string; changedAt: string };
export const categoryImageStamps: Record<string, CategoryImageStamp> =
    LIVE && LIVE.categoryStamps && typeof LIVE.categoryStamps === 'object' ? LIVE.categoryStamps : {};

// صورة غلاف القسم:
// - المفتاح مقفول: الصورة المختارة ثابتة.
// - المفتاح شغال والصورة اتغيرت في آخر ٣ أيام: الصورة المختارة هي اللي تظهر.
// - غير كده: الدوران العادي كل ٣ أيام على صور القسم.
const IMAGE_HOLD_MS = 3 * 24 * 60 * 60 * 1000;
export const categoryCoverFor = (cat: Category, day: number, nowMs: number = Date.now()): string => {
    if (cat.autoImage === false || cat.autoImage === 'fixed') return cat.image;
    const st = categoryImageStamps[cat.id];
    if (cat.image && st && st.image === cat.image && st.changedAt) {
        const at = Date.parse(st.changedAt);
        if (Number.isFinite(at)) {
            const age = nowMs - at;
            if (age >= 0 && age < IMAGE_HOLD_MS) return cat.image;
        }
    }
    return categoryCoverForDay(cat.id, day, cat.image);
};

// ترتيب الفئات في الصفحة الرئيسية زي ما طلبته: مطبخ، ركنة، انتريه، غرف نوم، صالون، غرف اطفال، سفرة، وبعدهم الباقي.
// ولو أم هيما كتبت أرقام ترتيب في اللوحة، الأرقام هي اللي بتمشي (أصغر رقم الأول) وبتغلب الترتيب الثابت ده.
const homeCategoryOrder = ['720', '724', '725', '722', '730', '723', '721'];
const defaultOrderedCategories: Category[] = [
    ...homeCategoryOrder.map((id) => categories.find((c) => c.id === id)).filter((c): c is Category => !!c),
    ...categories.filter((c) => !homeCategoryOrder.includes(c.id)),
];
export const orderedCategories: Category[] = sortByManualOrder(defaultOrderedCategories);

export type Product = {
    id: string;
    name: string;
    categoryId: string;
    short: string;
    // pdpShort: نسخة أقصر من الوصف بتدخل في سطر واحد على صفحة المنتج (الكارت بياخد short زي ما هو)
    pdpShort?: string;
    priceLabel: string;
    priceShort: string;
    priceNote: string;
    // عرض اليوم: السعر قبل الخصم وبعده (أرقام). بيتعرض بس لما الاتنين يكونوا موجودين على نفس الموديل،
    // وساعتها بلوك «عرض اليوم» في الرئيسية بياخد مكانه. عشان العرض يتشال: امسح الرقمين.
    offerOldPrice?: number;
    offerNewPrice?: number;
    badge: string;
    image: string;
    photos: string[];
    clip: string;
    // preview: معاينة الفيديو على الكارت في الجريد (بتشتغل لما الكارت يبان، وتتحمّل ساعتها بس)
    preview?: string;
    // videoItem: الموديل نفسه فيديو، فصفحته بتعرض الفيديو الطولي كامل
    videoItem?: boolean;
    // specs: بلوك مواصفات منظّم (عنوان + بنود) بيتعرض في «عن المنتج» فوق الوصف العادي
    specs?: { title: string; items: string[] }[];
    // clipAspect: نسبة أبعاد إطار الفيديو على صفحة الموديل لو الفيديو مش 9:16 (زي 2 / 3)
    clipAspect?: string;
    // contain: الصورة تبان كاملة جوّه الإطار بدل ما تتقص (بنستخدمها في صورة الكولاج)
    fit?: 'cover' | 'contain';
    colors: { name: string; hex: string }[];
    // photoLabels: اسم اللون تحت كل صورة في المعرض، لما الموديل نفسه متاح بأكتر من لون
    photoLabels?: string[];
    long: string;
};

// صور المطبخ الحقيقية بالترتيب اللي وصلت بيه. كل صورة = موديل لوحده.
// الترقيم: MOS100 لحد MOS133 — بترتيب اللي وصل، بعد استبعاد الصور المكرّرة واللي عليها ووتر مارك
export const kitchenPhotos = [
    k01, k02, k03, k04, k05, k06,
    k07, k08, k09, k10, k11, k12,
    k13, k14, k15, k16, k17, k18,
    k19, k20, k21, k22, k23, k24,
    k25, k26, k27, k28, k29, k30,
    k31, k32, k33, k34,
];

const kitchenShort = 'مطبخ عصري وأنيق تجربة طهي فريدة مع تصميمه المبتكر والمساحة الواسعة للتخزين.';

const kitchenLong = 'مطبخ عصري وأنيق تجربة طهي فريدة مع تصميمه المبتكر والمساحة الواسعة للتخزين. ✨ استمتع بتحضير أشهى المأكولات بوخزانات مغلقة تحمي أدوات المطبخ وتمنع تناثر الغبار والأوساخ. ✨ 🚀 أطلق إبداعك مع سطح الطهي الكبير والمستدام الذي يلبي احتياجاتك المختلفة. 🛡️ احمي مطبخك وعائلتك من درجات الحرارة المرتفعة بفضل نظام التبريد الفعال والممتاز. 💧 استفد من نظام التصريف السهل الذي يجعل تنظيف المكان مهمة ممتعة وسريعة. المطبخ المثالي لأسلوب حياة عصري، يشمل: ⚡ طاقة تخزين عالية في الأجهزة المنزلية لسهولة الحركة والتنظيم. ⚡ مستلزمات المطبخ عالية الجودة والمتانة لضمان تجربة استخدام ممتعة. ✨ تصميم عصري وأنيق يتناسب مع ديكورات المطابخ المتنوعة. يتم تنفيذ حسب المقاسات المطلوبة وحسب اللون. ضمان من المصنع. المقاسات والتفاصيل والسعر بنأكدهم لك من الواتس.';

const kitchenColors = [
    { name: 'بيج', hex: '#cbb79a' },
    { name: 'ابيض', hex: '#f2f1ee' },
    { name: 'اسود', hex: '#101010' },
    { name: 'رمادي', hex: '#8b8b8b' },
];

const kitchenProducts: Product[] = kitchenPhotos.map((photo, i) => ({
    id: `mos-${100 + i}`,
    name: `مطبخ MOS${100 + i}`,
    categoryId: '720',
    short: kitchenShort,
    // السعر مقفول على كل الموديلات لحد ما تتأكد الأرقام: مفيش سعر، ومفيش بديل مكانه.
    priceLabel: '',
    priceShort: '',
    priceNote: '',
    badge: '',
    image: photo,
    photos: [photo],
    clip: kitchenClips[i],
    colors: kitchenColors,
    long: kitchenLong,
}));

// انتريهات: صور حقيقية وصلت من صاحبة المتجر، كل صورة موديل لوحده، والترقيم MOS300 وطالع (بطلبها).
// السعر لسه ما وصلش، فمكان السعر سايبه فاضي ومش بيتعرض لحد ما يوصل الرقم.
export const salonPhotos = [a01, a02, a03, a04, a05, a06, a07];

const salonShort = 'موديل انتريه من مجموعة موبيليات المصطفى.';
const salonLong = 'موديل انتريه من مجموعة موبيليات المصطفى. ضمان من المصنع. المقاسات والتفاصيل والسعر بنأكدهم لك من الواتس.';

export const salonProducts: Product[] = salonPhotos.map((photo, i) => ({
    id: `mos-${300 + i}`,
    name: `انتريه MOS${300 + i}`,
    categoryId: '725',
    short: salonShort,
    priceLabel: '',
    priceShort: '',
    priceNote: '',
    badge: '',
    image: photo,
    photos: [photo],
    clip: salonClips[i],
    // a05 هي الصورة اللي فيها ٣ لوحات لنفس الطقم، فبنعرضها كاملة بدل ما تتقص
    fit: i === 4 ? 'contain' : 'cover',
    colors: [],
    long: salonLong,
}));

// سفرة: صور حقيقية من صاحبة المتجر، كل صورة موديل لوحده، والترقيم MOS200 وطالع.
// مفيش سعر لسه، ومفيش أي بديل مكتوب مكانه.
export const diningPhotos = [d01, d02, d03, d04, d05, d06, d07, d08, d09, d10];

const diningShort = 'موديل سفرة من مجموعة موبيليات المصطفى.';
const diningLong = 'موديل سفرة من مجموعة موبيليات المصطفى. ضمان من المصنع. المقاسات والتفاصيل والسعر بنأكدهم لك من الواتس.';

export const diningProducts: Product[] = diningPhotos.map((photo, i) => ({
    id: `mos-${200 + i}`,
    name: `سفرة MOS${200 + i}`,
    categoryId: '721',
    short: diningShort,
    priceLabel: '',
    priceShort: '',
    priceNote: '',
    badge: '',
    image: photo,
    photos: [photo],
    clip: diningClips[i],
    colors: [],
    long: diningLong,
}));

// وحدات تخزين: صور حقيقية من صاحبة المتجر، MOS400 وطالع، ومن غير سعر لحد ما يوصل.
export const storagePhotos = [u01, u02];

const storageShort = 'وحدة تخزين من مجموعة موبيليات المصطفى.';
const storageLong = 'وحدة تخزين من مجموعة موبيليات المصطفى. ضمان من المصنع. المقاسات والتفاصيل والسعر بنأكدهم لك من الواتس.';

export const storageProducts: Product[] = storagePhotos.map((photo, i) => ({
    id: `mos-${400 + i}`,
    name: `وحدة تخزين MOS${400 + i}`,
    categoryId: '727',
    short: storageShort,
    priceLabel: '',
    priceShort: '',
    priceNote: '',
    badge: '',
    image: photo,
    photos: [photo],
    clip: storageClips[i],
    colors: [],
    long: storageLong,
}));

// غرف اطفال: MOS500 وطالع، الترقيم مفتوح لحد ما توصل باقي الصور.
export const kidsPhotos = [n01];

const kidsShort = 'غرفة اطفال من مجموعة موبيليات المصطفى.';
const kidsLong = 'غرفة اطفال من مجموعة موبيليات المصطفى. ضمان من المصنع. المقاسات والتفاصيل والسعر بنأكدهم لك من الواتس.';

export const kidsProducts: Product[] = kidsPhotos.map((photo, i) => ({
    id: `mos-${500 + i}`,
    name: `نوم اطفال MOS${500 + i}`,
    categoryId: '723',
    short: kidsShort,
    priceLabel: '',
    priceShort: '',
    priceNote: '',
    badge: '',
    image: photo,
    photos: [photo],
    clip: kidsClips[i],
    colors: [],
    long: kidsLong,
}));

// ركنة: MOS600 وطالع. غرف نوم: MOS700 وطالع. الترقيم مفتوح في الاتنين.
export const cornerPhotos = [r01, r02, r03, r04, r05, r06, r07, r08, r09, r10];
export const bedroomPhotos = [b01, b02, b03, b04, b05, b06, b07];

const cornerShort = 'ركنة من مجموعة موبيليات المصطفى.';
const cornerLong = 'ركنة من مجموعة موبيليات المصطفى. ضمان من المصنع. المقاسات والتفاصيل والسعر بنأكدهم لك من الواتس.';
const bedroomShort = 'غرفة نوم من مجموعة موبيليات المصطفى.';
const bedroomLong = 'غرفة نوم من مجموعة موبيليات المصطفى. ضمان من المصنع. المقاسات والتفاصيل والسعر بنأكدهم لك من الواتس.';

export const cornerProducts: Product[] = cornerPhotos.map((photo, i) => ({
    id: `mos-${600 + i}`,
    name: `ركنة MOS${600 + i}`,
    categoryId: '724',
    short: cornerShort,
    priceLabel: '',
    priceShort: '',
    priceNote: '',
    badge: '',
    image: photo,
    photos: [photo],
    clip: cornerClips[i],
    colors: [],
    long: cornerLong,
}));

export const bedroomProducts: Product[] = bedroomPhotos.map((photo, i) => ({
    id: `mos-${700 + i}`,
    name: `غرفة نوم MOS${700 + i}`,
    categoryId: '722',
    short: bedroomShort,
    priceLabel: '',
    priceShort: '',
    priceNote: '',
    badge: '',
    image: photo,
    photos: [photo],
    clip: bedroomClips[i],
    colors: [],
    long: bedroomLong,
}));

// مكتب: MOS800 وطالع — مكتبات ومكاتب دراسية، الترقيم مفتوح.
export const deskPhotos = [m01, m02, m03, m04, m05, m06, m07, m08];

const deskShort = 'مكتب من مجموعة موبيليات المصطفى.';
const deskLong = 'مكتب من مجموعة موبيليات المصطفى. ضمان من المصنع. المقاسات والتفاصيل والسعر بنأكدهم لك من الواتس.';

export const deskProducts: Product[] = deskPhotos.map((photo, i) => ({
    id: `mos-${800 + i}`,
    name: `مكتب MOS${800 + i}`,
    categoryId: '728',
    short: deskShort,
    priceLabel: '',
    priceShort: '',
    priceNote: '',
    badge: '',
    image: photo,
    photos: [photo],
    clip: deskClips[i],
    colors: [],
    long: deskLong,
}));

const defaultProducts: Product[] = [...kitchenProducts, ...diningProducts, ...salonProducts, ...storageProducts, ...kidsProducts, ...cornerProducts, ...bedroomProducts, ...deskProducts];


export const products: Product[] = LIVE && Array.isArray(LIVE.products) && LIVE.products.length > 0 ? LIVE.products : defaultProducts;

/* ---------- مختارات اليوم: ٤ موديلات بتتغير كل يوم لوحدها ---------- */

// ترتيب ثابت بيوزع الأقسام على الكتالوج: كل مرة بياخد القسم اللي لسه فيه
// موديلات أكتر، وبيرفض ياخد نفس القسم مرتين ورا بعض، فالمطابخ (٣٤ موديل)
// بتتفرش على الطول ومفيش أربع مطابخ ورا بعض.
const featuredDeck: Product[] = (() => {
    const queues = categories
        .map((c) => ({ id: c.id, items: products.filter((p) => p.categoryId === c.id), at: 0 }))
        .filter((q) => q.items.length > 0);
    const deck: Product[] = [];
    let prev = '';
    const pick = (skipPrev: boolean) => {
        let best = -1;
        let bestLeft = -1;
        queues.forEach((q, i) => {
            const left = q.items.length - q.at;
            if (left <= 0) return;
            if (skipPrev && q.id === prev) return;
            if (left > bestLeft) {
                bestLeft = left;
                best = i;
            }
        });
        return best;
    };
    while (deck.length < products.length) {
        let idx = pick(true);
        if (idx < 0) idx = pick(false);
        if (idx < 0) break;
        deck.push(queues[idx].items[queues[idx].at]);
        queues[idx].at += 1;
        prev = queues[idx].id;
    }
    return deck;
})();

// رقم اليوم بتوقيت القاهرة: اليوم بيتقلب بعد نص الليل عندها.
export const storeDayNumber = (now: Date = new Date()) => {
    const key = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Africa/Cairo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(now);
    return Math.floor(Date.parse(`${key}T00:00:00Z`) / 86400000);
};

// رقم دورة الضهر بتوقيت القاهرة: الترتيب بيتقلب الساعة ١٢ الضهر مش نص الليل،
// عشان المتجر ما يتغيرش وهي نايمة. الدورة بتبدأ من ضهر اليوم لضهر اليوم اللي بعده.
// بنقرا تاريخ وساعة القاهرة المحلية نفسها، ولو الساعة لسه أقل من ١٢ بنرجع ليوم أمس.
// (طرح ١٢ ساعة من الوقت المطلق كان بيغلط يوم تغيير التوقيت الصيفي: الدورة كانت
// بتتقلب ١ الضهر أو ١١ الضهر بدل ١٢، فبنعتمد على الساعة المحلية على طول.)
// ---------- تثبيت ترتيب اليوم ----------
// أم هيما لو اختارت «ثابت» في المظهر، الترتيب بيتقفل على رقم الدورة اللي كانت شغالة
// وقت التثبيت (الرقم ده بيتكتب في theme.json وقت النشر)، وكل حاجة معتمدة على اليوم
// بتستخدمه: ترتيب المنتجات جوه القسم، البحث، صفوف الرئيسية، وأول صورة في القسم.
// من غير تثبيت (أو لو الرقم مش صالح) كل حاجة بترجع للدورة العادية زي ما كانت.
let pinnedCycleNumber: number | null = null;
export const setPinnedCycle = (value: number | null) => {
    const n = Number(value);
    pinnedCycleNumber = Number.isFinite(n) && n > 0 ? Math.trunc(n) : null;
};

export const storeNoonCycleNumber = (now: Date = new Date()) => {
    if (pinnedCycleNumber !== null) return pinnedCycleNumber;
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Africa/Cairo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(now);
    const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    const day = Math.floor(Date.parse(`${pick('year')}-${pick('month')}-${pick('day')}T00:00:00Z`) / 86400000);
    return Number(pick('hour')) < 12 ? day - 1 : day;
};

// ---------- ترتيب الأقسام اليومي ----------
// خلط ثابت بالتاريخ: نفس الترتيب لكل الزوار طول اليوم، وبيتغير بعد نص الليل بتوقيت القاهرة.
// مش عشوائي مع كل تحميل، عشان الصفحة ما تتقلبش تحت إيد اللي بيتفرج.
const hash32 = (s: string) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i += 1) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
};

// مولّد أرقام ثابت البذرة: نفس البذرة = نفس التتابع، عشان الترتيب يفضل زي ما هو لكل الزوار.
const mulberry32 = (seed: number) => {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), a | 1);
        t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};

// ترتيب القسم في يوم معيّن: خلط بالتاريخ، وبعده توزيع الفيديوهات على الشبكة بالتبادل
// عشان ما تتكدسش كلها فوق أو تحت.
export const categoryOrderForDay = (list: Product[], day: number): Product[] => {
    const rand = mulberry32(hash32(`category-${day}`));
    const shuffled = [...list];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rand() * (i + 1));
        const tmp = shuffled[i];
        shuffled[i] = shuffled[j];
        shuffled[j] = tmp;
    }
    const videos = shuffled.filter((p) => p.videoItem);
    const rest = shuffled.filter((p) => !p.videoItem);
    if (!videos.length || !rest.length) return shuffled;
    const out: Product[] = [];
    const step = rest.length / videos.length;
    let vi = 0;
    rest.forEach((p, i) => {
        if (vi < videos.length && i >= Math.round(vi * step)) {
            out.push(videos[vi]);
            vi += 1;
        }
        out.push(p);
    });
    while (vi < videos.length) {
        out.push(videos[vi]);
        vi += 1;
    }
    return out;
};

// ترتيب نافذة البحث («تصفّح المنتجات»): خلط ثابت ببذرة دورة الضهر بتوقيت القاهرة،
// فالصفحة بتتغير عند ١٢ الضهر وبتفضل زي ما هي لكل الزوار طول الدورة.
export const searchOrderForDay = (list: Product[], day: number): Product[] => {
    const rand = mulberry32(hash32(`search-${day}`));
    const out = [...list];
    for (let i = out.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rand() * (i + 1));
        const tmp = out[i];
        out[i] = out[j];
        out[j] = tmp;
    }
    return out;
};

// أول موديل في كل قسم في ترتيب اليوم — الرئيسية بتتجنبه في «عرض اليوم» عشان ما يتكررش
export const firstOfCategoryForDay = (day: number): Set<string> => {
    const byCat = new Map<string, Product[]>();
    products.forEach((p) => {
        const list = byCat.get(p.categoryId);
        if (list) list.push(p);
        else byCat.set(p.categoryId, [p]);
    });
    const first = new Set<string>();
    byCat.forEach((list) => {
        const ordered = categoryOrderForDay(list, day);
        if (ordered[0]) first.add(ordered[0].id);
    });
    return first;
};

// «منتجات مميزة»: بتتختار لوحدها كل يوم من الكتالوج كله بنفس بذرة التاريخ بتوقيت القاهرة،
// فالأربعة بيفضلوا زي ما هم طول اليوم وبيتغيروا بعد نص الليل. بنستبعد أول موديل في كل قسم.
export const featuredForDay = (day: number, avoid: Set<string> = new Set()): Product[] => {
    const rand = mulberry32(hash32(`featured-${day}`));
    const pool = products.filter((p) => !avoid.has(p.id));
    for (let i = pool.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rand() * (i + 1));
        const tmp = pool[i];
        pool[i] = pool[j];
        pool[j] = tmp;
    }
    return pool;
};

// ترتيب تاني لنفس الكتالوج، مزحزح، فصفوف اليوم ما بتاخدش نفس الموديلات.
const offerDeck: Product[] = (() => {
    const shift = Math.floor(featuredDeck.length / 3);
    return [...featuredDeck.slice(shift), ...featuredDeck.slice(0, shift)];
})();

// أداة واحدة بتحسب صفوف اليوم كلها مع بعض، وبتمنع إن موديل يظهر في أكتر من صف
// في نفس اليوم: أول صف بياخد اللي عايزه، واللي بعده بياخد من غير الموديلات اللي اتاخدت.
const rowStart = (day: number, n: number, perRow: number, shift: number) => {
    const perCycle = Math.max(1, Math.ceil(n / perRow));
    const cycle = Math.floor(day / perCycle);
    const pos = ((day % perCycle) + perCycle) % perCycle;
    return (perRow * pos + ((cycle * shift) % n) + n * 4) % n;
};

const takeRow = (deck: Product[], count: number, start: number, taken: Set<string>): Product[] => {
    const out: Product[] = [];
    const n = deck.length;
    for (let i = 0; i < n && out.length < count; i += 1) {
        const p = deck[(start + i) % n];
        if (taken.has(p.id)) continue;
        out.push(p);
        taken.add(p.id);
    }
    return out;
};

export type HomeRows = { featured: Product[]; offer: Product[]; best: Product[] };

// الأكثر طلباً: صاحبة المتجر قالت إن كل موديل بعتته اتعمل أكتر من ٤٠ مرة،
// فالكتالوج كله هو القايمة. لو حبت تقصرها على موديلات معينة، بنحط أرقامها هنا بس.
export const bestSellerPool: string[] = products.map((p) => p.id);
const BEST_ROW_SIZE = 4;

export const homeRowsForDay = (day: number, pool: string[] = bestSellerPool, avoid: Set<string> = new Set()): HomeRows => {
    const taken = new Set<string>();
    // الأربعة المميزين: اختيار يومي من الكتالوج كله، من غير أول موديل في أي قسم
    const featured = featuredForDay(day, avoid).slice(0, 4);
    featured.forEach((p) => taken.add(p.id));
    // عرض اليوم بيتجنّب أول موديل في كل قسم في ترتيب النهارده، عشان ما يبانش في مكانين
    const offerPool = offerDeck.filter((p) => !avoid.has(p.id));
    const offer = offerPool.length
        ? takeRow(offerPool, 3, rowStart(day, offerPool.length, 3, 7), taken)
        : [];
    // القايمة اللي بتوصل من صاحبة المتجر بترتب على ترتيب الكتالوج المخلوط،
    // عشان الصف ما يطلعش أربع مطابخ ورا بعض.
    const deckIndex = new Map(featuredDeck.map((p, i) => [p.id, i]));
    const bestDeck = pool
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is Product => !!p)
        .sort((a, b) => (deckIndex.get(a.id) ?? 0) - (deckIndex.get(b.id) ?? 0));
    // كل يومين: بنقسم اليوم على ٢ فالصف بيتغير مرة كل يومين.
    const best = bestDeck.length
        ? takeRow(bestDeck, Math.min(BEST_ROW_SIZE, bestDeck.length), rowStart(Math.floor(day / 2), bestDeck.length, BEST_ROW_SIZE, 5), taken)
        : [];
    return { featured, offer, best };
};

// ---------- صور أقسام الرئيسية: «أنا أختار» ----------
// كود المنتج بيتقري بأي شكل: MOS1234 أو mos-1234 أو بمسافات — كله يبقى mos-1234.
export const normalizeCode = (raw: unknown) =>
    String(raw || '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '')
        .replace(/^mos[-_ ]?(\d)/, 'mos-$1');

export const productByCode = new Map(products.map((p) => [normalizeCode(p.id), p]));

// صف القسم: لو «أنا أختار» وفيه أكواد صالحة، بناخد منها. الأكواد الغلط أو المنتج
// اللي مش موجود بيتجاهل بهدوء، ولو العدد مش كفاية بنكمّل من التلقائي عشان الصف ما يبانش مكسور.
export const homeRowForSection = (
    sec: HomeSection,
    day: number,
    autoPool: Product[],
    byCode: Map<string, Product> = productByCode,
): Product[] => {
    const count = Math.max(1, sec.count);
    const auto = autoPool.slice(0, count);
    if (sec.imageSource !== 'custom') return auto;
    const wanted: Product[] = [];
    const seen = new Set<string>();
    for (const raw of sec.codes || []) {
        const p = byCode.get(normalizeCode(raw));
        if (!p || seen.has(p.id)) continue;
        seen.add(p.id);
        wanted.push(p);
    }
    if (wanted.length === 0) return auto;
    let picked: Product[];
    if (sec.rotation === 'fixed') {
        picked = wanted.slice(0, count);
    } else {
        const n = wanted.length;
        const start = ((day % n) + n) % n;
        picked = Array.from({ length: Math.min(count, n) }, (_, i) => wanted[(start + i) % n]);
    }
    if (picked.length < count) {
        for (const p of auto) {
            if (picked.length >= count) break;
            if (!picked.some((x) => x.id === p.id)) picked.push(p);
        }
    }
    return picked.slice(0, count);
};

// ---------- البحث الذكي (مساعد المتجر) ----------
// مطابقة كلمات محلية على اسم المنتج ووصفه وقسمه وألوانه. مفيش أي خدمة خارجية ولا مفتاح.
const normAr = (v: unknown) =>
    String(v || '')
        .toLowerCase()
        .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
        .replace(/\u0640/g, '')
        .replace(/[أإآ]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();

const categoryNameOf = (id: string) => {
    const c = categories.find((x) => x.id === String(id));
    return c ? c.name : '';
};

// كلمات عامة مالهاش قيمة في المطابقة (لون، غرفة، طلب...) عشان ما تجيبش نتايج غلط
const AI_STOP = new Set([
    'لون', 'الوان', 'لونين', 'لغرفه', 'غرفه', 'غرف', 'مع', 'في', 'من', 'علي', 'الي', 'او', 'و',
    'كمان', 'عايز', 'عايزه', 'محتاج', 'محتاجه', 'ممكن', 'ليا', 'لي', 'عندك', 'عندكم', 'فيه', 'فيها',
    'شكل', 'موديل', 'موديلات', 'كود', 'سعر', 'بكام', 'كام', 'مقاس', 'مقاسات', 'جديد', 'جديده',
    'حلو', 'حلوه', 'جميل', 'جميله', 'ده', 'دي', 'ال', 'بتاع', 'بتاعت', 'زي', 'بس', 'ابي', 'عاوز',
]);

// كلمات الطراز: بتتحسب مطابقة قوية لأنها وصف حقيقي للموديل حتى لو مكتوبة في الوصف بس
const AI_STYLE = new Set(['مودرن', 'كلاسيك', 'كلاسيكي', 'كلاسيكيه', 'حديث', 'حديثه', 'موديرن']);

// حاجات المتجر ما بيبيعهاش: لو العميل طلبها منعرضش عليه أثاث غلط
const AI_NOT_FURNITURE = new Set([
    'ثلاجه', 'تلاجه', 'غساله', 'بوتاجاز', 'تكييف', 'تليفزيون', 'تلفزيون', 'شاشه', 'مكنسه', 'مروحه',
    'ميكروويف', 'ميكرويف', 'فريزر', 'كولر', 'سخان', 'مكواه', 'خلاط', 'لمبه', 'لمبات', 'نجفه',
    'سجاده', 'سجاد', 'ستاره', 'ستاير', 'مرتبه', 'مراتب', 'بطانيه', 'ملايه', 'طقم سفره', 'اطباق',
    'موبايل', 'لاب توب', 'لابتوب', 'كمبيوتر', 'ساعه', 'عربيه', 'عربية', 'دراجه', 'تلفون',
]);

export const aiSearch = (query: string, limit = 8): Product[] => {
    const q = normAr(query);
    if (!q) return [];
    const allTokens = q.split(' ').filter((t) => t.length > 1);
    // طلب حاجة المتجر ما بيبيعهاش؟ منرجّعش نتايج، والعميل بيتوجّه للواتس
    if (allTokens.some((t) => AI_NOT_FURNITURE.has(t))) return [];
    const tokens = allTokens.filter((t) => !AI_STOP.has(t));
    if (!tokens.length) return [];
    const scored: { p: Product; score: number }[] = [];
    for (const p of products) {
        const name = normAr(p.name);
        const cat = normAr(categoryNameOf(p.categoryId));
        const colors = normAr((p.colors || []).map((c) => (typeof c === 'string' ? c : c.name)).join(' '));
        const hay = normAr([p.name, p.short, p.long, categoryNameOf(p.categoryId), colors, (p.specs || []).join(' ')].join(' '));
        let score = 0;
        for (const t of tokens) {
            if (colors.includes(t)) { score += 2; continue; }
            if (!hay.includes(t)) continue;
            score += AI_STYLE.has(t) ? 2 : 1;
            if (name.includes(t)) score += 2;
            if (cat.includes(t)) score += 1;
        }
        if (name.includes(q)) score += 3;
        // لازم الكلمة تبقى مطابقة بجد (اسم أو لون أو قسم)، مش مجرد كلمة عابرة في الوصف
        if (score >= 2) scored.push({ p, score });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, limit).map((x) => x.p);
};

export const money = (n: number) => `${n.toLocaleString('en-US')} ج.م`;
