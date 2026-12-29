import { useEffect, useMemo, useRef, useState } from 'react';

// جولة في المصنع: ٨ محطات، كل محطة معرض صور كامل، قسم «قبل وبعد» بـ١٦ زوج، واختبار معلومات.
// كل صورة في الصفحة بتفتح ملء الشاشة: سحب للإصبع للتنقل، وضغط بإصبعين (أو دبل تاب) للتكبير.
type Station = { n: string; title: string; line: string; photos: string[] };

// عدد صور كل محطة (بيتحدث مع كل دفعة صور جديدة)
const COUNTS: Record<string, number> = { '01': 6, '02': 5, '03': 6, '04': 7, '05': 5, '06': 6, '07': 6, '08': 6 };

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

// أزواج «قبل وبعد»: قبل = الهيكل في الورشة، بعد = الشكل النهائي.
// الترتيب: غرف النوم والأطفال، بعدها المطابخ، بعدها الأنتيكة.
// عشان تشيل زوج، امسح سطره من القايمة دي بس.
type Pair = { title: string; before: string; after: string; fit?: 'cover' | 'contain' };

const PAIRS: Pair[] = [
    { title: 'سرير فراشة — غرفة أطفال', before: '/photos/factory/ba/pair01-before.jpg', after: '/photos/factory/ba/pair01-after.jpg' },
    { title: 'سرير صدفة — غرفة أطفال', before: '/photos/factory/ba/pair02-before.jpg', after: '/photos/factory/ba/pair02-after.jpg' },
    { title: 'غرفة أطفال بدولاب', before: '/photos/factory/ba/pair03-before.jpg', after: '/photos/factory/ba/pair03-after.jpg' },
    { title: 'غرفة أطفال — سريرين', before: '/photos/factory/ba/pair04-before.jpg', after: '/photos/factory/ba/pair04-after.jpg' },
    { title: 'سرير صدفة وتسريحة', before: '/photos/factory/ba/pair05-before.jpg', after: '/photos/factory/ba/pair05-after.jpg' },
    { title: 'تسريحة بمراية', before: '/photos/factory/ba/pair06-before.jpg', after: '/photos/factory/ba/pair06-after.jpg' },
    { title: 'سرير كلاسيك مشغول', before: '/photos/factory/ba/pair07-before.jpg', after: '/photos/factory/ba/pair07-after.jpg' },
    { title: 'سرير أمريكي', before: '/photos/factory/ba/pair08-before.jpg', after: '/photos/factory/ba/pair08-after.jpg' },
    { title: 'مطبخ بجزيرة', before: '/photos/factory/ba/pair09-before.jpg', after: '/photos/factory/ba/pair09-after.jpg' },
    { title: 'مطبخ بدولاب زجاج', before: '/photos/factory/ba/pair10-before.jpg', after: '/photos/factory/ba/pair10-after.jpg' },
    { title: 'مطبخ بمقابض نحاسية', before: '/photos/factory/ba/pair11-before.jpg', after: '/photos/factory/ba/pair11-after.jpg' },
    // ⬇️ أي مطبخ تاني يوصل من صاحبة المتجر: ضيف سطر هنا بصوره الصح
    { title: 'طقم أنتيكة', before: '/photos/factory/ba/pair12-before.jpg', after: '/photos/factory/ba/pair12-after.jpg' },
    { title: 'صالون مشغول', before: '/photos/factory/ba/pair13-before.jpg', after: '/photos/factory/ba/pair13-after.jpg' },
    { title: 'كنبة وفوتيه', before: '/photos/factory/ba/pair14-before.jpg', after: '/photos/factory/ba/pair14-after.jpg' },
    { title: 'فترينة بإضاءة داخلية', before: '/photos/factory/ba/pair15-before.jpg', after: '/photos/factory/ba/pair15-after.jpg', fit: 'contain' },
    { title: 'فترينة بدرف مشغول', before: '/photos/factory/ba/pair16-before.jpg', after: '/photos/factory/ba/pair16-after.jpg', fit: 'contain' },
];

const arNum = (n: number) => n.toLocaleString('ar-EG');
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

function useScrollLock() {
    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = prev; };
    }, []);
}

// عارض ملء الشاشة لصور المحطات: سحب يمين/شمال للتنقل، ضغط بإصبعين أو دبل تاب للتكبير.
function PhotoViewer({ photos, index, setIndex, onClose, title }: {
    photos: string[]; index: number; setIndex: (i: number) => void; onClose: () => void; title: string;
}) {
    const [zoom, setZoom] = useState({ s: 1, x: 0, y: 0 });
    const pts = useRef(new Map<number, { x: number; y: number }>());
    const st = useRef<any>(null);
    const lastTap = useRef(0);
    useScrollLock();

    useEffect(() => { setZoom({ s: 1, x: 0, y: 0 }); }, [index]);

    const go = (d: number) => setIndex(clamp(index + d, 0, photos.length - 1));

    const down = (e: React.PointerEvent) => {
        pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pts.current.size === 1) {
            st.current = { mode: 'one', x: e.clientX, y: e.clientY, zx: zoom.x, zy: zoom.y };
        } else if (pts.current.size === 2) {
            const [a, b] = [...pts.current.values()];
            st.current = { mode: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: zoom.s };
        }
    };
    const move = (e: React.PointerEvent) => {
        if (!pts.current.has(e.pointerId)) return;
        pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const s0 = st.current;
        if (!s0) return;
        if (s0.mode === 'pinch' && pts.current.size === 2) {
            const [a, b] = [...pts.current.values()];
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            setZoom((z) => ({ ...z, s: clamp(s0.s * (d / s0.d0), 1, 4) }));
        } else if (s0.mode === 'one' && zoom.s > 1) {
            setZoom((z) => ({ ...z, x: s0.zx + (e.clientX - s0.x), y: s0.zy + (e.clientY - s0.y) }));
        }
    };
    const up = (e: React.PointerEvent) => {
        const s0 = st.current;
        pts.current.delete(e.pointerId);
        if (!s0) return;
        if (s0.mode === 'one' && zoom.s === 1) {
            const dx = e.clientX - s0.x, dy = e.clientY - s0.y;
            if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                go(dx < 0 ? 1 : -1);
            } else if (Math.abs(dx) < 12 && Math.abs(dy) < 12) {
                const now = Date.now();
                if (now - lastTap.current < 320) {
                    setZoom(zoom.s > 1 ? { s: 1, x: 0, y: 0 } : { s: 2.4, x: 0, y: 0 });
                    lastTap.current = 0;
                } else {
                    lastTap.current = now;
                }
            }
        }
        if (pts.current.size === 0) st.current = null;
    };

    return (
        <div className="lb" role="dialog" aria-modal="true" aria-label={title}>
            <div className="lb-stage" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
                <img
                    src={photos[index]}
                    alt={title}
                    draggable={false}
                    style={{ transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.s})`, transition: zoom.s === 1 && zoom.x === 0 && zoom.y === 0 ? 'transform .18s' : 'none' }}
                />
            </div>
            <div className="lb-bar">
                <button type="button" onClick={() => go(-1)} disabled={index === 0} aria-label="الصورة اللي فاتت">‹</button>
                <span>{title} — {arNum(index + 1)} / {arNum(photos.length)}</span>
                <button type="button" onClick={() => go(1)} disabled={index === photos.length - 1} aria-label="الصورة اللي بعدها">›</button>
            </div>
            <button type="button" className="lb-close" onClick={onClose} aria-label="إغلاق">✕</button>
            <p className="lb-hint">اسحب لتغيير الصورة · اضغط مرتين للتكبير</p>
        </div>
    );
}

// عارض «قبل وبعد» ملء الشاشة: مسك الخط الذهبي بيحرّكه، والسحب بعيد عن الخط بينقل للقطعة اللي بعدها.
function PairViewer({ index, setIndex, onClose }: { index: number; setIndex: (i: number) => void; onClose: () => void }) {
    const [pos, setPos] = useState(50);
    const [nat, setNat] = useState({ w: 0, h: 0 });
    const [stage, setStage] = useState({ w: 0, h: 0 });
    const dragging = useRef(false);
    const box = useRef<HTMLDivElement | null>(null);
    const swipe = useRef<{ x: number; y: number } | null>(null);
    useScrollLock();

    useEffect(() => { setPos(50); }, [index]);
    useEffect(() => {
        const el = box.current;
        if (!el) return;
        const read = () => setStage({ w: el.clientWidth, h: el.clientHeight });
        read();
        const ro = new ResizeObserver(read);
        ro.observe(el);
        return () => ro.disconnect();
    }, [index]);

    // مقاس الصورة اللي بيتعرض فعلًا جوه الشاشة، عشان لافتات قبل/بعد تقعد على حواف الصورة نفسها
    const fit = useMemo(() => {
        if (!nat.w || !nat.h || !stage.w || !stage.h) return null;
        const k = Math.min(stage.w / nat.w, stage.h / nat.h);
        const w = nat.w * k, h = nat.h * k;
        return { w, h, x: (stage.w - w) / 2, y: (stage.h - h) / 2 };
    }, [nat, stage]);

    const p = PAIRS[index];
    const setFrom = (clientX: number) => {
        const r = box.current?.getBoundingClientRect();
        if (!r || !r.width) return;
        setPos(clamp(((clientX - r.left) / r.width) * 100, 4, 96));
    };

    return (
        <div className="lb" role="dialog" aria-modal="true" aria-label={p.title}>
            <div
                className="lb-stage lb-pair"
                ref={box}
                onPointerDown={(e) => { swipe.current = { x: e.clientX, y: e.clientY }; }}
                onPointerUp={(e) => {
                    const s = swipe.current;
                    swipe.current = null;
                    if (!s) return;
                    const dx = e.clientX - s.x, dy = e.clientY - s.y;
                    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                        setIndex(clamp(index + (dx < 0 ? 1 : -1), 0, PAIRS.length - 1));
                    }
                }}
            >
                <div className="lb-shot" style={fit ? { width: fit.w, height: fit.h, left: fit.x, top: fit.y } : { inset: 0 }}>
                    <div className="lb-layer"><img src={p.after} alt={`بعد — ${p.title}`} draggable={false} onLoad={(e) => setNat({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} /></div>
                    <div className="lb-layer top" style={{ clipPath: `inset(0 0 0 ${pos}%)` }}>
                        <img src={p.before} alt={`قبل — ${p.title}`} draggable={false} />
                    </div>
                    <span
                        className="ba-handle"
                        style={{ left: `${pos}%` }}
                        onPointerDown={(e) => { e.stopPropagation(); swipe.current = null; dragging.current = true; (e.target as Element).setPointerCapture(e.pointerId); }}
                        onPointerMove={(e) => { if (dragging.current) setFrom(e.clientX); }}
                        onPointerUp={() => { dragging.current = false; }}
                        onPointerCancel={() => { dragging.current = false; }}
                    ><i /></span>
                    <span className="ba-tag right">قبل</span>
                    <span className="ba-tag left">بعد</span>
                </div>
            </div>
            <div className="lb-bar">
                <button type="button" onClick={() => setIndex(clamp(index - 1, 0, PAIRS.length - 1))} disabled={index === 0} aria-label="القطعة اللي فاتت">‹</button>
                <span>{p.title} — {arNum(index + 1)} / {arNum(PAIRS.length)}</span>
                <button type="button" onClick={() => setIndex(clamp(index + 1, 0, PAIRS.length - 1))} disabled={index === PAIRS.length - 1} aria-label="القطعة اللي بعدها">›</button>
            </div>
            <button type="button" className="lb-close" onClick={onClose} aria-label="إغلاق">✕</button>
            <p className="lb-hint">اسحب الصورة لتغيير القطعة · حرّك الخط الذهبي تشوف الفرق</p>
        </div>
    );
}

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
    const [pos, setPos] = useState(50);
    const [pair, setPair] = useState(0);
    const [picked, setPicked] = useState<(string | null)[]>(() => QUESTIONS.map(() => null));
    const [bad, setBad] = useState<Record<string, boolean>>({});
    const [open, setOpen] = useState<{ s: number; i: number } | null>(null);
    const [pairOpen, setPairOpen] = useState<number | null>(null);
    const bar = useRef<HTMLDivElement | null>(null);
    const dragging = useRef(false);
    const startPt = useRef<{ x: number; y: number } | null>(null);
    const moved = useRef(false);

    const setFrom = (clientX: number) => {
        const box = bar.current?.getBoundingClientRect();
        if (!box || !box.width) return;
        setPos(clamp(((clientX - box.left) / box.width) * 100, 4, 96));
    };

    const score = useMemo(() => picked.reduce((s, p, i) => s + (p && p === QUESTIONS[i].a ? 10 : 0), 0), [picked]);
    const answered = picked.filter(Boolean).length;
    const badge = score >= 50 ? 'خبير تصنيع' : score >= 30 ? 'عارف المصنع' : answered ? 'لسه بتتعلم' : '';

    const markBad = (p: string) => setBad((cur) => (cur[p] ? cur : { ...cur, [p]: true }));
    const good = STATIONS.map((s) => s.photos.filter((p) => !bad[p]));
    const current = PAIRS[pair];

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

            <h2 className="store-sec-title store-exp-h2">قبل وبعد</h2>
            <p className="store-sec-sub store-exp-h2sub">نفس القطعة: من الهيكل الخشب في الورشة للشكل النهائي. اسحب الخط الذهبي تشوف الفرق، ودوس على الصورة تفتحها كبيرة وتقلّب بين القطع.</p>

            <div className="ba-box">
                <div
                    className={`ba-frame${current.fit === 'contain' ? ' fit-contain' : ''}`}
                    ref={bar}
                    onPointerDown={(e) => { startPt.current = { x: e.clientX, y: e.clientY }; moved.current = false; }}
                    onPointerMove={(e) => {
                        const s = startPt.current;
                        if (!s) return;
                        const dx = e.clientX - s.x, dy = e.clientY - s.y;
                        if (!dragging.current && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) dragging.current = true;
                        if (dragging.current) { moved.current = true; setFrom(e.clientX); }
                    }}
                    onPointerUp={() => { dragging.current = false; startPt.current = null; }}
                    onPointerCancel={() => { dragging.current = false; startPt.current = null; }}
                    onClick={() => { if (!moved.current) setPairOpen(pair); }}
                >
                    <div className="ba-layer"><img src={current.after} alt={`بعد — ${current.title}`} loading="lazy" /></div>
                    <div className="ba-layer top" style={{ clipPath: `inset(0 0 0 ${pos}%)` }}>
                        <img src={current.before} alt={`قبل — ${current.title}`} loading="lazy" />
                    </div>
                    <span className="ba-handle" style={{ left: `${pos}%` }} aria-hidden="true"><i /></span>
                    <span className="ba-tag right">قبل</span>
                    <span className="ba-tag left">بعد</span>
                    <button type="button" className="ba-expand" onClick={() => setPairOpen(pair)} aria-label="افتح الصورة ملء الشاشة">
                        <span aria-hidden="true">⤢</span> ملء الشاشة
                    </button>
                </div>
                <div className="ba-cap">
                    <span>{current.title}</span>
                    <span className="ba-count">{arNum(pair + 1)} / {arNum(PAIRS.length)}</span>
                </div>
                <div className="ba-strip">
                    {PAIRS.map((p, i) => (
                        <button
                            key={p.after}
                            type="button"
                            className={`ba-thumb${i === pair ? ' is-on' : ''}`}
                            onClick={() => { setPair(i); setPos(50); }}
                            aria-label={p.title}
                            aria-pressed={i === pair}
                        >
                            <img src={p.after.replace('/ba/', '/ba/t/').replace('-after.jpg', '.jpg')} alt="" loading="lazy" />
                        </button>
                    ))}
                </div>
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

            {open && good[open.s].length > 0 && (
                <PhotoViewer
                    photos={good[open.s]}
                    index={clamp(open.i, 0, good[open.s].length - 1)}
                    setIndex={(i) => setOpen({ s: open.s, i })}
                    onClose={() => setOpen(null)}
                    title={STATIONS[open.s].title}
                />
            )}
            {pairOpen !== null && (
                <PairViewer
                    index={pairOpen}
                    setIndex={(i) => { setPairOpen(i); setPair(i); }}
                    onClose={() => setPairOpen(null)}
                />
            )}
        </div>
    );
}
