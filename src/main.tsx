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
type LiveData = { products: any[] };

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
            (globalThis as any).__STORE_DATA__ = data;
        }
    } catch {
        /* لو الملف مش موجود، بنكمل بالبيانات المتجمّعة في الكود */
    }
}

(async () => {
    await loadLiveData();
    const { App } = await import('./App');
    createRoot(document.getElementById('root')!).render(
        <BrowserRouter>
            <App />
        </BrowserRouter>,
    );
})();
