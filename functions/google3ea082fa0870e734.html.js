// ملف تحقق Google Search Console.
// Cloudflare Pages بتحوّل أي طلب لملف .html للنسخة من غير .html (308)، وجوجل
// مش بيقبل التحويل في طريقة التحقق بالملف. الفنكشن دي بترجّع نفس محتوى الملف
// على مساره بالـ.html وبحالة 200.
const BODY = 'google-site-verification: google3ea082fa0870e734.html';

export function onRequestGet() {
    return new Response(BODY, {
        status: 200,
        headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' },
    });
}
