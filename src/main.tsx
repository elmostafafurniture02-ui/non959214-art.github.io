import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './fonts.css';
import './style.css';

// كروم بيبعت beforeinstallprompt مرة واحدة وبدري، غالبًا قبل ما الواجهة تتركّب
// (الصفحة بتستنى products.json الأول). فبنمسك الحدث هنا على طول ونحتفظ بيه،
// وزرار التثبيت في الهيدر بيقراه لما يظهر. لو مسكناهوش هنا الحدث بيضيع.
const installSlot = window as any;
installSlot.__INSTALL_PROMPT__ = installSlot.__INSTALL_PROMPT__ || null;
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installSlot.__INSTALL_PROMPT__ = e;
    window.dispatchEvent(new Event('store-install-ready'));
});
window.addEventListener('appinstalled', () => {
    installSlot.__INSTALL_PROMPT__ = null;
});

// كتالوج المنتجات في ملف واحد جانب الموقع (products.json)، ولوحة التحكم بتعدّله.
// كل نسخة من الموقع بتقرأ ملفها هي من نفس الدومين اللي فاتح منه، فمفيش نسخة
// معتمدة على التانية: أي استضافة يتحط عليها المتجر بتشتغل لوحدها.
type LiveData = { products: any[]; categories?: any[]; homeSections?: any[] };

async function loadLiveData() {
    try {
        const ctrl = new AbortController();
        // الملف كبر مع كل موديل جديد (بقى حوالي ٨٠٠ كيلو)، و٢.٥ ثانية كانت بتقطع التحميل
        // على نت بطيء فالصفحة كانت بتقع على بيانات الكود القديمة. ١٥ ثانية أمان.
        const timer = setTimeout(() => ctrl.abort(), 15000);
        const res = await fetch(`/products.json?v=${Date.now()}`, { signal: ctrl.signal, cache: 'no-store' });
        clearTimeout(timer);
        if (!res.ok) return;
        const json = await res.json();
        // الملف ممكن يكون { products: [...] } أو قائمة منتجات على طول.
        const data: LiveData = Array.isArray(json) ? { products: json } : json;
        if (data && Array.isArray(data.products) && data.products.length > 0) {
            // بنحافظ على الأقسام لو كانت اتحطت قبل كده: استبدال الكائن كان بيمسحها
            // وترجع أقسام الكود، فأي قسم جديد من اللوحة كان بيختفي.
            const prev: any = (globalThis as any).__STORE_DATA__ || {};
            if ((!Array.isArray((data as any).categories) || (data as any).categories.length === 0) &&
                Array.isArray(prev.categories) && prev.categories.length > 0) {
                (data as any).categories = prev.categories;
            }
            if ((!Array.isArray((data as any).homeSections) || (data as any).homeSections.length === 0) &&
                Array.isArray(prev.homeSections) && prev.homeSections.length > 0) {
                (data as any).homeSections = prev.homeSections;
            }
            (globalThis as any).__STORE_DATA__ = data;
        }
    } catch {
        /* لو الملف مش موجود، بنكمل بالبيانات المتجمّعة في الكود */
    }
}

// ألوان الموقع واللوجو: ملف صغير (theme.json) بيتقرأ قبل ما الواجهة تتركّب،
// ولوحة التحكم بتعدّله. لو الملف مش موجود أو فيه قيمة غلط، بنكمل بألوان الكود زي ما هي.
const THEME_VARS: Record<string, string> = {
    bg: '--bg',
    card: '--card',
    ink: '--ink',
    gold: '--gold',
    goldBright: '--gold-bright',
    foot: '--foot',
};
const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim());

function applyTheme(theme: Record<string, unknown>) {
    const decls: string[] = [];
    for (const [key, cssVar] of Object.entries(THEME_VARS)) {
        const value = theme[key];
        if (isHex(value)) decls.push(`${cssVar}:${value.trim()}`);
    }
    if (decls.length === 0) return;
    let style = document.getElementById('store-theme') as HTMLStyleElement | null;
    if (!style) {
        style = document.createElement('style');
        style.id = 'store-theme';
        document.head.appendChild(style);
    }
    const bodyBg = isHex(theme.bg) ? `body{background:${theme.bg.trim()}}` : '';
    style.textContent = `.store{${decls.join(';')}}${bodyBg}`;
}

async function loadTheme() {
    try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 6000);
        const res = await fetch(`/theme.json?v=${Date.now()}`, { signal: ctrl.signal, cache: 'no-store' });
        clearTimeout(timer);
        if (!res.ok) return;
        const json = await res.json();
        if (!json || typeof json !== 'object' || Array.isArray(json)) return;
        (globalThis as any).__STORE_THEME__ = json;
        applyTheme(json as Record<string, unknown>);
        // الواجهة بتقرأ المناسبات والزينة وقت الرسم، فلازم تعرف إن الملف وصل.
        window.dispatchEvent(new Event('store-theme'));
    } catch {
        /* مفيش theme.json؟ بنكمل بألوان الكود */
    }
}

// الأقسام: ملف صغير (categories.json) بيتقرأ مع بيانات المنتجات، ولوحة التحكم بتعدّله.
// لو الملف مش موجود أو فاضي، بنكمل بقايمة الأقسام المكتوبة في الكود زي ما هي.
async function loadCategories() {
    try {
        let res: Response | null = null;
        // محاولتين: لو الشبكة قطعت مرة، الأقسام كانت بترجع لقايمة الكود وأي قسم جديد يختفي.
        for (let attempt = 0; attempt < 2 && !res; attempt++) {
            try {
                const ctrl = new AbortController();
                const timer = setTimeout(() => ctrl.abort(), 8000);
                const r = await fetch(`/categories.json?v=${Date.now()}`, { signal: ctrl.signal, cache: 'no-store' });
                clearTimeout(timer);
                if (r.ok) res = r;
                else if (attempt === 0) await new Promise((ok) => setTimeout(ok, 400));
            } catch {
                if (attempt === 0) await new Promise((ok) => setTimeout(ok, 400));
            }
        }
        if (!res) return;
        const json = await res.json();
        const list = Array.isArray(json) ? json : json && Array.isArray(json.categories) ? json.categories : null;
        if (!list || list.length === 0) return;
        const clean = list
            .filter((c: any) => c && c.id && c.name)
            .map((c: any) => {
                const o = c.order === null || c.order === undefined || c.order === '' ? null : Number(c.order);
                return {
                    id: String(c.id),
                    name: String(c.name),
                    count: Number(c.count) || 0,
                    image: String(c.image || ''),
                    order: Number.isFinite(o as number) ? o : null,
                    // «تتغير لوحدها»: شغالة إلا لو الاختيار «ثابتة» (أو false القديمة). الغياب = شغالة.
                    autoImage: !(c.autoImage === false || c.autoImage === 'fixed'),
                };
            });
        if (clean.length === 0) return;
        const data: any = (globalThis as any).__STORE_DATA__ || {};
        data.categories = clean;
        (globalThis as any).__STORE_DATA__ = data;
    } catch {
        /* مفيش categories.json؟ بنكمل بأقسام الكود */
    }
}

// تواريخ تغيير صور الأقسام (docs/categories-state.json): بيتولّد مع كل نشرة.
async function loadCategoryStamps() {
    try {
        const r = await fetch(`/categories-state.json?v=${Date.now()}`, { cache: 'no-store' });
        if (!r.ok) return;
        const json = await r.json();
        if (!json || typeof json !== 'object') return;
        const data: any = (globalThis as any).__STORE_DATA__ || {};
        data.categoryStamps = json;
        (globalThis as any).__STORE_DATA__ = data;
    } catch {
        /* مفيش ملف؟ الدوران بيكمل زي ما هو */
    }
}

// أقسام الرئيسية: صفوف المنتجات اللي بتظهر في الرئيسية (docs/home-sections.json).
async function loadHomeSections() {
    try {
        let res: Response | null = null;
        for (let attempt = 0; attempt < 2 && !res; attempt++) {
            try {
                const ctrl = new AbortController();
                const timer = setTimeout(() => ctrl.abort(), 8000);
                const r = await fetch(`/home-sections.json?v=${Date.now()}`, { signal: ctrl.signal, cache: 'no-store' });
                clearTimeout(timer);
                if (r.ok) res = r;
                else if (attempt === 0) await new Promise((ok) => setTimeout(ok, 400));
            } catch {
                if (attempt === 0) await new Promise((ok) => setTimeout(ok, 400));
            }
        }
        if (!res) return;
        const json = await res.json();
        const list = Array.isArray(json) ? json : json && Array.isArray(json.sections) ? json.sections : null;
        if (!list || list.length === 0) return;
        const data: any = (globalThis as any).__STORE_DATA__ || {};
        data.homeSections = list;
        (globalThis as any).__STORE_DATA__ = data;
    } catch {
        /* مفيش home-sections.json؟ بنكمل بالصفوف الافتراضية */
    }
}

// الألعاب والتجارب (docs/experiences.json): كل لعبة ليها «تظهر في المتجر» أو «مخفية»،
// وصفحة «الألعاب والتجارب» في اللوحة بتعدّله. لو الملف مش موجود بنكمل بألعاب الكود.
async function loadExperiences() {
    try {
        let res: Response | null = null;
        for (let attempt = 0; attempt < 2 && !res; attempt++) {
            try {
                const ctrl = new AbortController();
                const timer = setTimeout(() => ctrl.abort(), 8000);
                const r = await fetch(`/experiences.json?v=${Date.now()}`, { signal: ctrl.signal, cache: 'no-store' });
                clearTimeout(timer);
                if (r.ok) res = r;
                else if (attempt === 0) await new Promise((ok) => setTimeout(ok, 400));
            } catch {
                if (attempt === 0) await new Promise((ok) => setTimeout(ok, 400));
            }
        }
        if (!res) return;
        const json = await res.json();
        const list = Array.isArray(json) ? json : json && Array.isArray(json.items) ? json.items : null;
        if (!list || list.length === 0) return;
        const data: any = (globalThis as any).__STORE_DATA__ || {};
        data.experiences = list;
        (globalThis as any).__STORE_DATA__ = data;
    } catch {
        /* مفيش experiences.json؟ بنكمل بألعاب الكود */
    }
}

(async () => {
    // الأقسام لازم تتحط بعد المنتجات: loadLiveData بيستبدل __STORE_DATA__ كله،
    // فلو جت الأول كان الأقسام بتتمسح وترجع لأقسام الكود.
    await loadLiveData();
    await Promise.all([loadTheme(), loadCategories(), loadHomeSections(), loadCategoryStamps(), loadExperiences()]);
    // ترتيب اليوم: لو الاختيار في المظهر «ثابت»، بنقفل على رقم الدورة المسجّل في theme.json
    // (بيتكتب تلقائي وقت النشر). أي حاجة تانية = الترتيب بيتغير كل يوم زي العادي.
    // الاستيراد هنا بالديناميك مش فوق: data.ts بيقرا المنتجات وقت تحميله، فلازم يكون
    // بعد loadLiveData عشان ياخد المنتجات الحقيقية مش نسخة الكود.
    {
        const { setPinnedCycle } = await import('./data');
        const theme = (globalThis as any).__STORE_THEME__ || {};
        setPinnedCycle(theme.dailyOrderMode === 'fixed' ? Number(theme.pinnedCycle) : null);
    }
    const { App } = await import('./App');
    createRoot(document.getElementById('root')!).render(
        <BrowserRouter>
            <App />
        </BrowserRouter>,
    );
})();
