import { useEffect, useMemo, useState } from 'react';

// لعبة «خمن الغرفة دي»: صورة غرفة مغششة، وتلات اختيارات، والصورة بتوضح بعد الاختيار.
type Prod = { id: string; name: string; image: string; categoryId: string };

const GROUPS: Record<string, string> = {
    '720': 'مطبخ',
    '721': 'سفرة',
    '722': 'غرفة نوم',
    '723': 'غرفة نوم أطفال',
    '724': 'ركنة',
    '725': 'انتريه',
    '728': 'مكتب',
    '730': 'صالون',
};

const OPTION_POOL = ['مطبخ', 'سفرة', 'غرفة نوم', 'ركنة', 'مكتب'];

function pick<T>(arr: T[], n: number) {
    const copy = [...arr];
    const out: T[] = [];
    while (copy.length && out.length < n) out.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
    return out;
}

type Q = { prod: Prod; answer: string; options: string[] };

function makeQuestion(prods: Prod[]): Q | null {
    const usable = prods.filter((p) => p.image && GROUPS[p.categoryId] && OPTION_POOL.includes(GROUPS[p.categoryId]));
    if (!usable.length) return null;
    const prod = usable[Math.floor(Math.random() * usable.length)];
    const answer = GROUPS[prod.categoryId];
    const others = OPTION_POOL.filter((o) => o !== answer);
    const options = pick([answer, ...pick(others, 2)], 3);
    return { prod, answer, options };
}

function SadFace() {
    return (
        <svg className="guess-face" viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" strokeWidth="2.5" />
            <circle cx="23" cy="26" r="3" fill="currentColor" />
            <circle cx="41" cy="26" r="3" fill="currentColor" />
            <path d="M20 44c4-5 20-5 24 0" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            <path d="M24 31c1 6 3 8 5 8M40 31c-1 6-3 8-5 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
        </svg>
    );
}

export default function GuessRoom() {
    const [prods, setProds] = useState<Prod[]>([]);
    const [q, setQ] = useState<Q | null>(null);
    const [picked, setPicked] = useState<string | null>(null);
    const [score, setScore] = useState(0);
    const [asked, setAsked] = useState(0);

    useEffect(() => {
        let alive = true;
        fetch('/products.json')
            .then((r) => r.json())
            .then((j) => {
                if (!alive) return;
                const list: Prod[] = Array.isArray(j.products) ? j.products : [];
                setProds(list);
                setQ(makeQuestion(list));
            })
            .catch(() => { if (alive) setProds([]); });
        return () => { alive = false; };
    }, []);

    const correct = picked !== null && q !== null && picked === q.answer;
    const next = () => {
        setPicked(null);
        setQ(makeQuestion(prods));
    };

    const choose = (opt: string) => {
        if (picked || !q) return;
        setPicked(opt);
        setAsked((a) => a + 1);
        if (opt === q.answer) setScore((s) => s + 1);
    };

    const confetti = useMemo(() => Array.from({ length: 16 }, (_, i) => ({
        id: i,
        left: 6 + (i * 6.1) % 88,
        delay: (i % 8) * 0.09,
        hue: (i * 47) % 360,
        drift: (i % 2 ? 1 : -1) * (10 + (i * 7) % 30),
    })), [picked]);

    return (
        <div className="guess-wrap">
            <div className="guess-head">
                <span className="guess-score">صح {score} من {asked}</span>
            </div>
            {!q && <p className="store-lead diff-loading">بنجهّز الصور…</p>}
            {q && (
                <>
                    <div className={`guess-frame${picked ? ' is-open' : ''}`}>
                        <img src={q.prod.image} alt="غرفة" draggable={false} />
                        {!picked && <span className="guess-blur-hint">دي أنهي غرفة؟</span>}
                        {picked && correct && (
                            <div className="guess-confetti" aria-hidden="true">
                                {confetti.map((c) => (
                                    <span key={c.id} style={{ left: `${c.left}%`, animationDelay: `${c.delay}s`, background: `hsl(${c.hue} 90% 62%)`, ['--drift' as any]: `${c.drift}px` }} />
                                ))}
                            </div>
                        )}
                        {picked && !correct && <div className="guess-sad"><SadFace /><span>غلط، دي {q.answer}</span></div>}
                    </div>
                    <div className="guess-options">
                        {q.options.map((opt) => (
                            <button
                                key={opt}
                                type="button"
                                className={`guess-opt${picked ? (opt === q.answer ? ' is-right' : opt === picked ? ' is-wrong' : '') : ''}`}
                                onClick={() => choose(opt)}
                                disabled={!!picked}
                            >
                                {opt}
                            </button>
                        ))}
                    </div>
                    {picked && (
                        <div className="guess-after">
                            <span className={`guess-verdict${correct ? ' ok' : ' no'}`}>
                                {correct ? 'صح! دي ' + q.answer : 'الإجابة الصح: ' + q.answer}
                            </span>
                            <button type="button" className="store-btn store-btn-gold" onClick={next}>صورة تانية</button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
