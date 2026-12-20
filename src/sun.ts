// قرص الشمس في الرئيسية: بيحسب مكان الشمس الحقيقي فوق المنيا من غير أي API
// ولا مكتبة — معادلة شمسية بسيطة (NOAA) بالدرجات، وكل حساباتها بالتوقيت
// العالمي فمش محتاجة توقيت محلي ولا تغيير التوقيت الصيفي.

export type SunArc = {
    /** 0 = لسه ما طلعتش / 1 = غربت خلاص — نسبة اليوم اللي عدّت */
    progress: number;
    /** ارتفاع الشمس عن الأفق بالدرجات (سالب يعني تحت الأفق) */
    elevation: number;
    /** الشمس فوق الأفق دلوقتي */
    up: boolean;
};

const RAD = Math.PI / 180;

const MINYA = { lat: 28.1, lon: 30.75 };

export function sunArc(date: Date, lat = MINYA.lat, lon = MINYA.lon): SunArc {
    const start = Date.UTC(date.getUTCFullYear(), 0, 1);
    const dayOfYear = Math.floor((date.getTime() - start) / 86400000) + 1;
    const minutesUTC = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;

    // الزاوية الموسمية
    const g = ((2 * Math.PI) / 365) * (dayOfYear - 1 + (minutesUTC / 60 - 12) / 24);

    // معادلة الزمن بالدقايق
    const eqTime =
        229.18 *
        (0.000075 +
            0.001868 * Math.cos(g) -
            0.032077 * Math.sin(g) -
            0.014615 * Math.cos(2 * g) -
            0.040849 * Math.sin(2 * g));

    // ميل الشمس
    const decl =
        0.006918 -
        0.399912 * Math.cos(g) +
        0.070257 * Math.sin(g) -
        0.006758 * Math.cos(2 * g) +
        0.000907 * Math.sin(2 * g) -
        0.002697 * Math.cos(3 * g) +
        0.00148 * Math.sin(3 * g);

    // زاوية الساعة بالدرجات: سالب قبل الضهر، موجب بعده
    const hourAngle = (minutesUTC + eqTime + 4 * lon) / 4 - 180;

    const latRad = lat * RAD;
    // زاوية الشروق والغروب (ارتفاع الشمس -0.833° عند الأفق)
    const cosH0 =
        Math.cos(90.833 * RAD) / (Math.cos(latRad) * Math.cos(decl)) - Math.tan(latRad) * Math.tan(decl);
    const h0 = Math.acos(Math.min(1, Math.max(-1, cosH0))) / RAD;

    const elevation =
        Math.asin(
            Math.sin(latRad) * Math.sin(decl) +
                Math.cos(latRad) * Math.cos(decl) * Math.cos(hourAngle * RAD),
        ) / RAD;

    const progress = Math.min(1, Math.max(0, (hourAngle + h0) / (2 * h0)));

    return { progress, elevation, up: Math.abs(hourAngle) < h0 };
}

/** للتجربة بس: ?sun=13.5 معناها الساعة ١٣:٣٠ بالتوقيت العالمي النهاردة */
export function testInstant(now: Date): Date | null {
    if (typeof window === 'undefined') return null;
    const raw = new URLSearchParams(window.location.search).get('sun');
    if (!raw) return null;
    const hours = Number(raw);
    if (!Number.isFinite(hours)) return null;
    const d = new Date(now);
    d.setUTCHours(0, 0, 0, 0);
    return new Date(d.getTime() + hours * 3600000);
}

/**
 * للمعاينة بس: ?h=14 أو ?t=14:30 بيثبّت الشمس على الساعة دي بتوقيت القاهرة
 * النهاردة، عشان تقدر تشوف الشمس في أي وقت من اليوم. من غير البارامتر
 * السلوك عادي: الوقت الحقيقي.
 */
export function previewInstant(now: Date): Date | null {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const raw = (params.get('h') || params.get('t') || '').trim();
    if (!raw) return null;
    const match = raw.match(/^(\d{1,2})(?::(\d{1,2}))?$/);
    if (!match) return null;
    const hour = Number(match[1]);
    const minute = match[2] ? Number(match[2]) : 0;
    if (!(hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59)) return null;

    // تاريخ النهاردة وتوقيت القاهرة دلوقتي، عشان نعرف الفرق عن التوقيت العالمي
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Africa/Cairo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    })
        .formatToParts(now)
        .reduce<Record<string, string>>((acc, part) => {
            acc[part.type] = part.value;
            return acc;
        }, {});

    const cairoNow = Date.UTC(
        Number(parts.year),
        Number(parts.month) - 1,
        Number(parts.day),
        Number(parts.hour) % 24,
        Number(parts.minute),
    );
    const offset = Math.round((cairoNow - now.getTime()) / 60000) * 60000;
    const target = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), hour, minute);
    return new Date(target - offset);
}
