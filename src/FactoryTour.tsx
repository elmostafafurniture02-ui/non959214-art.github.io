import { useMemo, useRef, useState } from 'react';

// جولة في المصنع: ٨ محطات، كل محطة معرض صور كامل، قبل/بعد بالسحب، واختبار معلومات.
type Station = { n: string; title: string; line: string; photos: string[] };

// عدد صور كل محطة (بيتحدث مع كل دفعة صور جديدة)
const COUNTS: Record<string, number> = { '01': 6, '02': 5, '03': 6, '04': 7, '05': 5, '06': 6, '07': 6 };

function photosFor(n: string): string[] {
    const count = COUNTS[n] ?? 0;
    return Array.from({ length: count }, (_, i) => `/photos/factory/${n}-${i + 1}.jpg`);
}

const STATIONS: Station[] = [
    { n: '01', title: 'مخزن الأخشاب', line: 'خشب خام من أجود الأنواع، بنختاره بنفسنا عشان يعيش عمر طويل.', photos: photosFor('01') },
    { n: '02', title: 'قسم التقطيع والتصنيع', line: 'بنقطع بمقاس مضبوط، عشان كل قطعة تطلع مظبوطة من أول مرة.', photos: photosFor('02') },
    { n: '03', title: 'قسم النجارة والتجميع', line: 'أيد محترفة تجمّع كل قطعة، عشان تطلع متينة وتفضل معاك سنين.', photos: photosFor('03') },
    { n: '04', title: 'قسم التنجيد', line: 'إسفنج وقماش وغرز متساوية، عشان القعدة تبقى مريحة من أول لحظة.', photos: photosFor('04') },
    { n: '05', title: 'قسم الصنفرة والتجهيز', line: 'صنفرة على مراحل وتنضيف كل فراغ، عشان السطح يطلع ناعم ومستوي.', photos: photosFor('05') },
    { n: '06', title: 'قسم الدهانات والتشطيب', line: 'دهان بمراحل، عشان اللون يثبت واللمعة تعيش.', photos: photosFor('06') },
    { n: '07', title: 'مراقبة الجودة', line: 'كل قطعة بتتراجع قبل ما تخرج، عشان اللي يوصلك يستاهل.', photos: photosFor('07') },
    { n: '08', title: 'معرض المنتجات النهائية', line: 'هنا تشوف الشغل على الطبيعة وتلمسه بنفسك قبل ما تطلب.', photos: photosFor('08') },
];

const QUESTIONS = [
    { q: 'أي مرحلة تأتي بعد التجميع؟', a: 'الصنفرة والتجهيز', opts: ['التقطيع والتصنيع', 'الصنفرة والتجهيز', 'مراقبة الجودة'] },
    { q: 'أول مرحلة في المصنع إيه؟', a: 'مخزن الأخشاب', opts: ['مخزن الأخشاب', 'الدهانات والتشطيب', 'التنجيد'] },
    { q: 'الراحة تبدأ من أنهي قسم؟', a: 'قسم التنجيد', opts: ['قسم النجارة', 'قسم التنجيد', 'معرض المنتجات'] },
    { q: 'فين بتظهر شخصية القطعة؟', a: 'الدهانات والتشطيب', opts: ['مخزن الأخشاب', 'الدهانات والتشطيب', 'التقطيع'] },
    { q: 'مين اللي بيراجع القطعة قبل ما تخرج؟', a: 'مراقبة الجودة', opts: ['مراقبة الجودة', 'التنجيد', 'الصنفرة'] },
    { q: 'آخر محطة في الجولة؟', a: 'معرض المنتجات النهائية', opts: ['معرض المنتجات النهائية', 'قسم التنجيد', 'مخزن الأخشاب'] },
];

// الصور اللي مش موجودة بتتشال من القايمة، فالمحطة اللي فيها ٤ صور بتعرض ٤ بس
// والعداد والتنقل في اللايت بوكس بيمشوا على الموجود فعلًا.
function Gallery({ photos, title, onOpen, onBad }: { photos: string[]; title: string; onOpen: (i: number) => void; onBad: (p: string) => void }) {
    if (!photos.length) {
        return (
            <div className="factory-ph" aria-hidden="true">
                <b>صور المحطة</b>
                <i>قادمة</i>
            </div>
        );
    }
    return (
        <div className="factory-strip">
            {photos.map((p, i) => (
                <button key={p} type="button" className="factory-thumb" onClick={() => onOpen(i)} aria-label={`${title} — صورة ${i + 1}`}>
                    <img src={p} alt="" loading="lazy" onError={() => onBad(p)} />
                </button>
            ))}
        </div>
    );
}

export default function FactoryTour() {
    const [pos, setPos] = useState(52);
    const [picked, setPicked] = useState<(string | null)[]>(() => QUESTIONS.map(() => null));
    const [bad, setBad] = useState<Record<string, boolean>>({});
    const [beforeBad, setBeforeBad] = useState(false);
    const [afterBad, setAfterBad] = useState(false);
    const [open, setOpen] = useState<{ s: number; i: number } | null>(null);
    const bar = useRef<HTMLDivElement | null>(null);

    const drag = (clientX: number) => {
        const box = bar.current?.getBoundingClientRect();
        if (!box || !box.width) return;
        const p = ((clientX - box.left) / box.width) * 100;
        setPos(Math.min(96, Math.max(4, p)));
    };

    const score = useMemo(() => picked.reduce((s, p, i) => s + (p && p === QUESTIONS[i].a ? 10 : 0), 0), [picked]);
    const answered = picked.filter(Boolean).length;
    const badge = score >= 50 ? 'خبير تصنيع' : score >= 30 ? 'عارف المصنع' : answered ? 'لسه بتتعلم' : '';

    const markBad = (p: string) => setBad((cur) => (cur[p] ? cur : { ...cur, [p]: true }));
    const good = STATIONS.map((s) => s.photos.filter((p) => !bad[p]));
    const openPhoto = open ? good[open.s][open.i] || '' : '';
    const move = (dir: number) => setOpen((cur) => {
        if (!cur) return cur;
        const next = cur.i + dir;
        if (next < 0 || next >= good[cur.s].length) return cur;
        return { ...cur, i: next };
    });

    return (
        <div className="factory-wrap">
            <p className="factory-kicker">زوّار… ابدأ الجولة داخل المصنع</p>
            <h1 className="store-title">جولة في المصنع</h1>
            <p className="store-lead">من الخشب الخام لحد القطعة اللي في بيتك — ٨ محطات، وكل محطة بصورها كاملة.</p>

            <h2 className="store-sec-title store-exp-h2">محطات الجولة</h2>
            <div className="factory-grid">
                {STATIONS.map((s, si) => (
                    <article key={s.n} className="factory-card">
                        <div className="factory-card-head">
                            <span className="factory-card-n">{s.n}</span>
                            <div>
                                <h3>{s.title}</h3>
                                <p>{s.line}</p>
                            </div>
                        </div>
                        <Gallery photos={good[si]} title={s.title} onOpen={(i) => setOpen({ s: si, i })} onBad={markBad} />
                    </article>
                ))}
            </div>

            <h2 className="store-sec-title store-exp-h2">من قطعة خشب إلى تحفة فنية</h2>
            <p className="store-sec-sub store-exp-h2sub">اسحب المؤشر في النص وشوف الفرق.</p>
            <div
                className="factory-ba"
                ref={bar}
                onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag(e.clientX); }}
                onPointerMove={(e) => { if (e.buttons) drag(e.clientX); }}
                role="slider"
                aria-label="مقارنة قبل وبعد"
                aria-valuenow={Math.round(pos)}
                aria-valuemin={0}
                aria-valuemax={100}
                tabIndex={0}
            >
                <div className="factory-ba-layer">
                    {beforeBad ? <span className="factory-ph big" aria-hidden="true"><b>قبل</b><i>الصورة قادمة</i></span> : <img src="/photos/factory/before.jpg" alt="قبل التشطيب" onError={() => setBeforeBad(true)} />}
                </div>
                <div className="factory-ba-layer top" style={{ clipPath: `inset(0 0 0 ${pos}%)` }}>
                    {afterBad ? <span className="factory-ph big" aria-hidden="true"><b>بعد</b><i>الصورة قادمة</i></span> : <img src="/photos/factory/after.jpg" alt="بعد التشطيب" onError={() => setAfterBad(true)} />}
                </div>
                <span className="factory-ba-handle" style={{ left: `${pos}%` }} aria-hidden="true"><i /></span>
                <span className="factory-ba-tag right">بعد</span>
                <span className="factory-ba-tag left">قبل</span>
            </div>

            <h2 className="store-sec-title store-exp-h2">اختبر معلوماتك</h2>
            <p className="store-sec-sub store-exp-h2sub">٦ أسئلة من الجولة — كل إجابة صح بـ١٠ نقاط.</p>
            <div className="factory-quiz">
                {QUESTIONS.map((q, qi) => (
                    <div key={q.q} className="factory-q">
                        <p className="factory-q-txt">{qi + 1}. {q.q}</p>
                        <div className="factory-q-opts">
                            {q.opts.map((o) => {
                                const chosen = picked[qi] === o;
                                const right = o === q.a;
                                const done = picked[qi] !== null;
                                const cls = !done ? '' : right ? ' is-right' : chosen ? ' is-wrong' : '';
                                return (
                                    <button
                                        key={o}
                                        type="button"
                                        className={`factory-opt${cls}`}
                                        disabled={done}
                                        onClick={() => setPicked((cur) => cur.map((v, i) => (i === qi ? o : v)))}
                                    >
                                        {o}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>
            <div className="factory-score">
                <span>نقاطك: {score} من {QUESTIONS.length * 10}</span>
                {badge && <span className="factory-badge">شارة: {badge}</span>}
            </div>

            {open && (
                <div className="factory-lightbox" onClick={() => setOpen(null)} role="dialog" aria-modal="true" aria-label={STATIONS[open.s].title}>
                    <img src={openPhoto} alt={STATIONS[open.s].title} onClick={(e) => e.stopPropagation()} />
                    <div className="factory-lb-bar" onClick={(e) => e.stopPropagation()}>
                        <button type="button" onClick={() => move(-1)} aria-label="الصورة اللي فاتت">‹</button>
                        <span>{STATIONS[open.s].title} — {open.i + 1} / {good[open.s].length}</span>
                        <button type="button" onClick={() => move(1)} aria-label="الصورة اللي بعدها">›</button>
                    </div>
                    <button type="button" className="factory-lb-close" onClick={() => setOpen(null)} aria-label="إغلاق">✕</button>
                </div>
            )}
        </div>
    );
}
