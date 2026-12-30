import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { products, store } from './data';
import type { Product } from './data';

/* بروفايل بيتك: أربع أسئلة صغيرة، وبعدها بروفايل للبيت — القطع اللي تناسبه،
   والمقاسات والخامات، وموديلات من شغلنا، وزرار يبعت الإجابات لأم هيما على واتساب.
   مفيش أي سعر على الصفحة: السعر والتفاصيل بيتكلموا عليه على واتساب زي باقي المتجر. */

type Opt = { id: string; label: string; note?: string };

const WHO: Opt[] = [
    { id: 'new', label: 'عروسين لسه بيتجهزوا', note: 'بيت جديد من الأول' },
    { id: 'kids', label: 'عيلة فيها أطفال صغار', note: 'حاجات عملية وتستحمل' },
    { id: 'big', label: 'عيلة كبيرة', note: 'ناس كتير ومساحات' },
    { id: 'alone', label: 'ساكن لوحدي', note: 'على قدّي وفي مكان للشغل' },
    { id: 'guests', label: 'بيت فيه ضيوف وعزومات كتير', note: 'قعدة وسفرة للزيارات' },
];

const SPACE: Opt[] = [
    { id: 'small', label: 'أوضة صغيرة', note: 'أقل من ٣ في ٣ متر' },
    { id: 'mid', label: 'أوضة متوسطة', note: 'حوالي ٣ في ٤ متر' },
    { id: 'big', label: 'أوضة كبيرة', note: '٤ في ٥ متر أو أكتر' },
    { id: 'unknown', label: 'مش عارف لسه', note: 'مش مشكلة، إحنا نحسبها معاك' },
];

const COLORS: Opt[] = [
    { id: 'wood', label: 'بني خشبي', note: 'خشب طبيعي دافي' },
    { id: 'white', label: 'أبيض وألباستر', note: 'نضيف وبيوسّع الأوضة' },
    { id: 'beige', label: 'بيج وكريمي', note: 'هادي ومريح للعين' },
    { id: 'gray', label: 'رمادي', note: 'شيك ومطفي' },
    { id: 'gold', label: 'أسود ودهبي', note: 'شياكة وقيمة' },
];

const MONEY: Opt[] = [
    { id: 'save', label: 'عايز أوفّر', note: 'قطع عملية على قد الإيد' },
    { id: 'mid', label: 'في النص', note: 'خامات حلوة وتكلفة معقولة' },
    { id: 'top', label: 'الجودة أهم', note: 'خامات وتفاصيل تعيش' },
    { id: 'open', label: 'مش محددة لسه', note: 'بنتكلم ونشوف' },
];

type Pick = { cat: string; name: string; why: string };

// القطع اللي بنرشحها حسب مين عايش في البيت
const PIECES: Record<string, Pick[]> = {
    new: [
        { cat: '722', name: 'غرفة نوم', why: 'تبدأ بيها بيتك: سرير ودولاب وتسريحة على مقاس أوضتك.' },
        { cat: '721', name: 'سفرة', why: 'أول حاجة بتجمعكم على طعامة.' },
        { cat: '724', name: 'ركنة', why: 'قعدة يومية مريحة وتستقبل بيها أهلك.' },
        { cat: '720', name: 'مطبخ', why: 'بيتفصّل على مقاس الأوضة وعلى الطريقة اللي بتحب تطبخ بيها.' },
        { cat: '727', name: 'وحدات تخزين', why: 'تلم كل حاجة من أول يوم بدل ما تتراكم.' },
    ],
    kids: [
        { cat: '723', name: 'أوضة أطفال', why: 'سرير ودولاب بحواف مدورة وخامات سهلة التنضيف.' },
        { cat: '724', name: 'ركنة', why: 'قماشها يستحمل اللعب والتنضيف اليومي.' },
        { cat: '727', name: 'وحدات تخزين', why: 'مكان للّعب والهدوم والكتب بعيد عن الأرض.' },
        { cat: '721', name: 'سفرة', why: 'سفرة عملية تاخد العيلة كلها.' },
        { cat: '722', name: 'غرفة نوم', why: 'دولاب كبير يسد احتياج البيت كله.' },
    ],
    big: [
        { cat: '721', name: 'سفرة', why: 'تاخد العدد كله وقت الأكل واللمّة.' },
        { cat: '722', name: 'غرفة نوم', why: 'دولاب كبير ووحدة على الحيطة يوفّروا مكان.' },
        { cat: '724', name: 'ركنة', why: 'قعدة كبيرة تقعد فيها العيلة كلها.' },
        { cat: '723', name: 'أوضة أطفال', why: 'سريرين أو سرير بدور في أوضة واحدة.' },
        { cat: '727', name: 'وحدات تخزين', why: 'التخزين هو اللي بيخلي البيت الكبير مرتّب.' },
    ],
    alone: [
        { cat: '728', name: 'مكتب', why: 'مكان تخلص فيه شغلك وتقرا فيه.' },
        { cat: '725', name: 'انتريه', why: 'قطعة واحدة مريحة أحسن من كذا قطعة صغيرة.' },
        { cat: '722', name: 'غرفة نوم', why: 'سرير ودولاب على مقاس الأوضة، من غير زحمة.' },
        { cat: '727', name: 'وحدات تخزين', why: 'تستغل الحيطان وتوفّر مساحة.' },
    ],
    guests: [
        { cat: '721', name: 'سفرة', why: 'تاخد الضيوف كلهم وقت العزومة.' },
        { cat: '730', name: 'صالون', why: 'قعدة للزيارات منفصلة عن قعدة البيت.' },
        { cat: '725', name: 'انتريه', why: 'قعدة مريحة وواسعة للاستقبال.' },
        { cat: '729', name: 'ديكورات خشبية', why: 'بتكمّل شكل البيت وبتستقبل بيها نظر الضيوف.' },
    ],
};

const WHO_ADVICE: Record<string, string> = {
    new: 'ابدأ باللي بتستعمله كل يوم: سرير ودولاب، وركنة للقعدة. بعد كده كمّل سفرة وتخزين.',
    kids: 'خلي بالك من الحواف المدورة، والخامات اللي تتنضف بسهولة، ورفوف على قد إيد الطفل.',
    big: 'مساحات التخزين هي اللي تفرق في بيت كبير: دولاب كبير، وحدات على الحيطة، وسفرة تاخد العدد كله.',
    alone: 'قطعة واحدة كبيرة أحسن من كذا قطعة صغيرة. ركنة مريحة ومكتب هما أساس أوضتك.',
    guests: 'خلي عندك قعدة للزيارات وسفرة تاخد الضيوف، والصالون بيفرق في العزومات.',
};

const SPACE_ADVICE: Record<string, string> = {
    small: 'سيب ٧٠ سم على الأقل للحركة حوالين السرير أو الكنبة. في المساحة الصغيرة الركنة الصغيرة أو الانتريه بياخدوا مساحة أقل، والتخزين على الحيطة بيوفّر مكان.',
    mid: 'أوضة ٣ في ٤ تاخد سرير ١٦٠ مع دولاب وتسريحة، أو ركنة كاملة مع ترابيزة، وسيب ممر ٧٠ سم للحركة.',
    big: 'أوضة ٤ في ٥ تاخد سرير ١٨٠ أو ٢٠٠، وركنة كبيرة مع ترابيزتين، وسفرة ٦ أو ٨ أفراد.',
    unknown: 'قيس طول وعرض الأوضة بالمتر، وحدد فين الباب والشباك. أداة المقاسات في المتجر هتساعدك تحسب المقاس اللي يناسبك.',
};

const COLOR_ADVICE: Record<string, string> = {
    wood: 'الخشب الطبيعي بيكبر معاك ويبان أحلى مع الوقت، وبيستحمل الاستعمال اليومي. بنعمله بأي درجة تحبها.',
    white: 'اللاكيه الأبيض بيفتح الأوضة وبيبان نضيف، وسهل التنضيف.',
    beige: 'البيج والكريمي دافيين، وبيخفوا آثر الاستعمال أكتر من الأبيض الفاتح.',
    gray: 'الرمادي المطفي شكله عصري وهادي، وبيليق مع الإضاءة القوية.',
    gold: 'الأسود مع الدهبي شياكة، وبيبان أحلى مع إضاءة دافية وقطع مش كتير.',
};

const MONEY_ADVICE: Record<string, string> = {
    save: 'بنرشحلك قطع عملية ومقاسات مناسبة، ونوصل لحل في حدود اللي في بالك.',
    mid: 'فيه اختيارات كتير في النص، وخامات بتعيش سنين.',
    top: 'بنختار الخشب والتشطيب اللي يعيش، والتفاصيل هي اللي بتفرق.',
    open: 'مش لازم تحدد دلوقتي. ابعت البروفايل، ونتكلم في اللي يناسبك.',
};

const NAME_KEY = 'store-player-name';

const arNum = (n: number) => n.toLocaleString('ar-EG');

function readName(): string {
    try {
        const v = window.localStorage.getItem(NAME_KEY);
        return v ? v.trim() : '';
    } catch {
        return '';
    }
}

// اختيار الموديلات: من أقسام البروفايل، بيتغير كل يوم عشان الزائر ما يشوفش نفس الصور
// كل مرة. الترتيب ثابت في نفس اليوم لكل الناس اللي إجاباتهم زي بعض.
function pickProducts(catIds: string[], seed: number, count = 6): Product[] {
    const pools = catIds
        .map((id) => products.filter((p) => p.categoryId === id && p.image))
        .filter((list) => list.length > 0);
    if (pools.length === 0) return [];
    const out: Product[] = [];
    const seen = new Set<string>();
    for (let round = 0; round < 40 && out.length < count; round++) {
        for (let k = 0; k < pools.length && out.length < count; k++) {
            const pool = pools[k];
            const at = (seed * 13 + round * 7 + k * 11) % pool.length;
            const p = pool[at];
            if (seen.has(p.id)) continue;
            seen.add(p.id);
            out.push(p);
        }
    }
    return out;
}

const hashOf = (s: string) => {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100000;
    return h;
};

const STEPS = [
    { title: 'مين عايش في البيت؟', sub: 'اختار الأقرب ليك، عشان نعرف القطع اللي تناسبكم.', opts: WHO },
    { title: 'مساحة الأوضة اللي بتفرشها؟', sub: 'المقاس بيفرق في حجم القطعة اللي تناسبك.', opts: SPACE },
    { title: 'الألوان اللي بتحبها؟', sub: 'اختار اللون اللي بترتاح له، والباقي علينا.', opts: COLORS },
    { title: 'ميزانيتك في حدود إيه؟', sub: 'كلام عام بس، والسعر بنبعته على واتساب.', opts: MONEY },
];

// المفتاح في «المظهر» (theme.json → profile): «hide» = الصفحة مش متاحة، بترجع للرئيسية.
const profileOn = () => {
    const t = (globalThis as any).__STORE_THEME__;
    return !!t && t.profile === 'show';
};

export default function Profile() {
    const [step, setStep] = useState(0);
    const [answers, setAnswers] = useState<Record<number, string>>({});
    const [name, setName] = useState(readName);
    const [started, setStarted] = useState(false);
    const [done, setDone] = useState(false);

    const who = answers[0] || '';
    const space = answers[1] || '';
    const color = answers[2] || '';
    const money = answers[3] || '';

    const label = (opts: Opt[], id: string) => opts.find((o) => o.id === id)?.label || '';

    const profile = useMemo(() => {
        const picks = PIECES[who] || [];
        const seed = hashOf(`${who}|${space}|${color}|${money}`) + Math.floor(Date.now() / 86400000);
        const items = pickProducts(picks.map((p) => p.cat), seed);
        return { picks, items };
    }, [who, space, color, money]);

    const waHref = useMemo(() => {
        const lines = [
            'السلام عليكم، عملت بروفايل بيتي من المتجر:',
            name ? `الاسم: ${name}` : '',
            `مين في البيت: ${label(WHO, who)}`,
            `مساحة الأوضة: ${label(SPACE, space)}`,
            `الألوان: ${label(COLORS, color)}`,
            `الميزانية: ${label(MONEY, money)}`,
            `القطع اللي طلعت لي: ${profile.picks.map((p) => p.name).join('، ')}`,
            'عايز أعرف التفاصيل والسعر.',
        ].filter(Boolean);
        return `https://wa.me/${store.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
    }, [name, who, space, color, money, profile.picks]);

    if (!profileOn()) return <Navigate to="/" replace />;

    const choose = (value: string) => {
        const next = { ...answers, [step]: value };
        setAnswers(next);
        if (step < STEPS.length - 1) setStep(step + 1);
        else setDone(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const restart = () => {
        setAnswers({});
        setStep(0);
        setStarted(true);
        setDone(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    if (done && who) {
        return (
            <div className="prof-wrap">
                <nav className="store-crumb" aria-label="مسار">
                    <Link to="/">الرئيسية</Link><span>‹</span>
                    <Link to="/experiences">تجارب المتجر</Link><span>‹</span>
                    <span>بروفايل بيتك</span>
                </nav>
                <h1 className="store-title">بروفايل بيتك</h1>
                <p className="prof-hello">{name ? `أهلاً يا ${name}، ` : ''}ده اللي يناسب بيتك من شغلنا.</p>

                <section className="prof-sum">
                    <span className="prof-sum-badge" aria-hidden="true">✓</span>
                    <div>
                        <p className="prof-sum-t">{label(WHO, who)}</p>
                        <p className="prof-sum-s">
                            {label(SPACE, space)} · {label(COLORS, color)} · {label(MONEY, money)}
                        </p>
                    </div>
                </section>

                <section className="prof-sec">
                    <h2 className="prof-h">القطع اللي تناسبك</h2>
                    <ul className="prof-list">
                        {profile.picks.map((p, i) => (
                            <li key={p.cat} className="prof-li">
                                <span className="prof-li-n">{arNum(i + 1)}</span>
                                <span className="prof-li-txt">
                                    <span className="prof-li-h">{p.name}</span>
                                    <span className="prof-li-p">{p.why}</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="prof-sec">
                    <h2 className="prof-h">مقاسات وخامات تهمك</h2>
                    <p className="prof-p"><b>المقاس:</b> {SPACE_ADVICE[space]}</p>
                    <p className="prof-p"><b>الخامة:</b> {COLOR_ADVICE[color]}</p>
                    <p className="prof-p"><b>على قد إيدك:</b> {WHO_ADVICE[who]}</p>
                    <p className="prof-p"><b>الميزانية:</b> {MONEY_ADVICE[money]}</p>
                    <p className="prof-note">
                        كل حاجة بنعملها على المقاس، واللون على ذوقك. لو محتاج تعرف مقاس أوضتك بالظبط،{' '}
                        <a className="prof-inline" href="/size/">استخدم أداة المقاسات</a>.
                    </p>
                </section>

                {profile.items.length > 0 && (
                    <section className="prof-sec">
                        <h2 className="prof-h">موديلات من شغلنا على ذوقك</h2>
                        <p className="prof-sub">دوس على أي موديل تشوف صورته وتفاصيله.</p>
                        <div className="prof-grid">
                            {profile.items.map((p) => {
                                // الكود بيتفصل عن الاسم: الاسم يبقى سطرين على الأكتر، والكود في سطر
                                // صغير تحته، فكروت الصف الواحد بتبقى بنفس الطول والوصف ملزوق في صورته.
                                const m = p.name.match(/MOS\s*\d+[A-Z]?/i);
                                const code = m ? m[0].replace(/\s+/g, '') : '';
                                const clean = m
                                    ? p.name.replace(m[0], '').replace(/\s{2,}/g, ' ').replace(/[—–-]\s*$/, '').trim()
                                    : p.name;
                                return (
                                    <Link key={p.id} to={`/product/${p.id}`} className="prof-pcard">
                                        <span className="prof-pimg"><img src={p.image} alt={clean} loading="lazy" /></span>
                                        <span className="prof-pbody">
                                            <span className="prof-pname">{clean}</span>
                                            {code && <span className="prof-pcode">{code}</span>}
                                        </span>
                                    </Link>
                                );
                            })}
                        </div>
                    </section>
                )}

                <section className="prof-sec prof-cta-sec">
                    <h2 className="prof-h">ابعت البروفايل على واتساب</h2>
                    <p className="prof-p">
                        زرار واحد بيبعت إجاباتك على واتساب المتجر، ونرد عليك بالتفاصيل والسعر.
                    </p>
                    {!name && (
                        <div className="prof-name-row">
                            <input
                                className="prof-input"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="اسمك (مش إلزامي)"
                                aria-label="اسمك"
                                maxLength={30}
                            />
                        </div>
                    )}
                    <a className="prof-wa" href={waHref} target="_blank" rel="noopener noreferrer">
                        ابعت البروفايل على واتساب
                    </a>
                    <p className="prof-note">مفيش أسعار على الموقع — السعر والتفاصيل بنبعتها على واتساب.</p>
                    <div className="prof-actions">
                        <button type="button" className="prof-restart" onClick={restart}>ابدأ من جديد</button>
                        <Link className="prof-restart" to="/categories">اتفرج على الأقسام</Link>
                    </div>
                </section>
            </div>
        );
    }

    if (!started && Object.keys(answers).length === 0) {
        return (
            <div className="prof-wrap">
                <nav className="store-crumb" aria-label="مسار">
                    <Link to="/">الرئيسية</Link><span>‹</span>
                    <Link to="/experiences">تجارب المتجر</Link><span>‹</span>
                    <span>بروفايل بيتك</span>
                </nav>
                <h1 className="store-title">بروفايل بيتك</h1>
                <p className="store-lead">
                    أربع أسئلة صغيرة، وفي الآخر بروفايل لبيتك: القطع اللي تناسبه، والمقاسات والخامات، وموديلات من شغلنا.
                </p>
                <ul className="prof-intro">
                    <li>مين عايش في البيت</li>
                    <li>مساحة الأوضة</li>
                    <li>الألوان اللي بتحبها</li>
                    <li>ميزانيتك</li>
                </ul>
                <div className="prof-name-row">
                    <input
                        className="prof-input"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="اسمك (مش إلزامي)"
                        aria-label="اسمك"
                        maxLength={30}
                    />
                </div>
                <button
                    type="button"
                    className="prof-start"
                    onClick={() => {
                        const clean = name.trim().slice(0, 30);
                        setName(clean);
                        if (clean) {
                            try { window.localStorage.setItem(NAME_KEY, clean); } catch { /* التخزين مقفول */ }
                        }
                        setStarted(true);
                    }}
                >
                    يلا نبدأ
                </button>
                <p className="prof-note">مفيش أسعار على الموقع — بنبعتلك التفاصيل والسعر على واتساب.</p>
            </div>
        );
    }

    const current = STEPS[step];
    const pct = Math.round(((step + 1) / STEPS.length) * 100);
    return (
        <div className="prof-wrap">
            <nav className="store-crumb" aria-label="مسار">
                <Link to="/">الرئيسية</Link><span>‹</span>
                <Link to="/experiences">تجارب المتجر</Link><span>‹</span>
                <span>بروفايل بيتك</span>
            </nav>
            <div className="prof-prog">
                <span className="prof-prog-t">سؤال {arNum(step + 1)} من {arNum(STEPS.length)}</span>
                <span className="prof-bar"><span style={{ width: `${pct}%` }} /></span>
            </div>
            <h1 className="prof-q">{current.title}</h1>
            <p className="prof-qsub">{current.sub}</p>
            <div className="prof-opts">
                {current.opts.map((o) => (
                    <button
                        key={o.id}
                        type="button"
                        className={`prof-opt${answers[step] === o.id ? ' is-on' : ''}`}
                        onClick={() => choose(o.id)}
                    >
                        <span className="prof-opt-l">{o.label}</span>
                        {o.note && <span className="prof-opt-n">{o.note}</span>}
                    </button>
                ))}
            </div>
            <div className="prof-actions">
                {step > 0 && (
                    <button type="button" className="prof-back" onClick={() => { setStep(step - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>رجوع</button>
                )}
                {step === STEPS.length - 1 && who && (
                    <button type="button" className="prof-back" onClick={() => setDone(true)}>شوف البروفايل</button>
                )}
            </div>
        </div>
    );
}
