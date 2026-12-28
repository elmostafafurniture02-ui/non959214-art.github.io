import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

// لعبة تصميم الغرفة 3D: غرفة بمنظور، قطع أثاث تتسحب على الأرضية، نقاط على التنسيق.
type Piece = {
    key: string;
    label: string;
    w: number; // عرض بالسم على الأرض
    d: number; // عمق
    h: number; // ارتفاع
    kind: 'sofa' | 'table' | 'rug' | 'lamp' | 'plant' | 'chair' | 'shelf';
    color: string;
};

const PIECES: Piece[] = [
    { key: 'sofa', label: 'كنبة', w: 210, d: 90, h: 85, kind: 'sofa', color: '#6b6f76' },
    { key: 'table', label: 'ترابيزة', w: 110, d: 70, h: 42, kind: 'table', color: '#8a5a33' },
    { key: 'rug', label: 'سجادة', w: 240, d: 160, h: 2, kind: 'rug', color: '#b9a074' },
    { key: 'lamp', label: 'أباجورة', w: 45, d: 45, h: 150, kind: 'lamp', color: '#d8c49a' },
    { key: 'plant', label: 'نبات', w: 55, d: 55, h: 120, kind: 'plant', color: '#4c7a46' },
    { key: 'chair', label: 'كرسي', w: 60, d: 60, h: 90, kind: 'chair', color: '#7a5236' },
    { key: 'shelf', label: 'رف', w: 150, d: 40, h: 180, kind: 'shelf', color: '#9a7a52' },
];

const SPOTS: [number, number][] = [[0.5, 0.78], [0.24, 0.62], [0.76, 0.62], [0.86, 0.86], [0.14, 0.86], [0.5, 0.5], [0.66, 0.94]];

const ROOM_W = 520; // سم
const ROOM_D = 420; // سم

type Placed = { id: number; key: string; x: number; z: number };

type Level = { id: number; title: string; brief: string; target: number };

const LEVELS: Level[] = [
    { id: 1, title: 'ركنة بسيطة', brief: 'حط كنبة وترابيزة وسجادة في نص الغرفة، وسيب مساحة للمشي.', target: 55 },
    { id: 2, title: 'ركنة كاملة', brief: 'زوّد إضاءة ونبات وكرسي كمان، وخلي التوزيع متوازن.', target: 75 },
    { id: 3, title: 'غرفة متكاملة', brief: 'لف الغرفة كلها: خمس قطع على الأقل، وكل حاجة في مكانها.', target: 90 },
];

type Prod = { id: string; name: string; image: string; categoryId: string };

const SUGG_CAT: Record<string, string> = {
    sofa: 'ركنة', table: 'ترابيزة', rug: 'سجادة', lamp: 'أباجورة', plant: 'نبات', chair: 'كرسي', shelf: 'مكتبة',
};

function pieceOf(key: string) {
    return PIECES.find((p) => p.key === key) || PIECES[0];
}

function scoreOf(placed: Placed[], level: Level) {
    if (!placed.length) return { total: 0, parts: [] as { label: string; got: number; max: number }[] };
    const used = new Set(placed.map((p) => p.key));
    const variety = Math.min(used.size, 5) * 6;
    const count = Math.min(placed.length, 6) * 5;
    // توازن: مركز القطع قريب من نص الغرفة
    const cx = placed.reduce((s, p) => s + p.x, 0) / placed.length;
    const cz = placed.reduce((s, p) => s + p.z, 0) / placed.length;
    const drift = Math.hypot(cx - 0.5, cz - 0.55);
    const balance = Math.max(0, Math.round(25 - drift * 60));
    // مساحة فاضية: مش كل القطع فوق بعض
    let crowd = 0;
    for (let i = 0; i < placed.length; i += 1) {
        for (let j = i + 1; j < placed.length; j += 1) {
            const d = Math.hypot(placed[i].x - placed[j].x, placed[i].z - placed[j].z);
            if (d < 0.12) crowd += 1;
        }
    }
    const space = Math.max(0, 20 - crowd * 7);
    const need = level.id === 1 ? ['sofa', 'table', 'rug'] : level.id === 2 ? ['sofa', 'table', 'rug', 'lamp'] : ['sofa', 'table', 'rug', 'lamp', 'plant'];
    const must = need.every((k) => used.has(k)) ? 15 : 0;
    const parts = [
        { label: 'تنوّع القطع', got: variety, max: 30 },
        { label: 'عدد القطع', got: count, max: 30 },
        { label: 'التوازن', got: balance, max: 25 },
        { label: 'مساحة فاضية', got: space, max: 20 },
        { label: 'قطع المستوى', got: must, max: 15 },
    ];
    const total = Math.min(100, parts.reduce((s, p) => s + p.got, 0));
    return { total, parts };
}

function Furniture({ piece }: { piece: Piece }) {
    const c = piece.color;
    if (piece.kind === 'rug') {
        return <div className="r3-rug" style={{ background: `linear-gradient(140deg, ${c}, #8d7654)` }} />;
    }
    if (piece.kind === 'table') {
        return (
            <div className="r3-table">
                <span className="r3-table-top" style={{ background: `linear-gradient(160deg, ${c}, #6a4324)` }} />
                <span className="r3-table-leg l" />
                <span className="r3-table-leg r" />
            </div>
        );
    }
    if (piece.kind === 'lamp') {
        return (
            <div className="r3-lamp">
                <span className="r3-lamp-shade" style={{ background: `linear-gradient(160deg, ${c}, #b99b62)` }} />
                <span className="r3-lamp-pole" />
                <span className="r3-lamp-foot" />
            </div>
        );
    }
    if (piece.kind === 'plant') {
        return (
            <div className="r3-plant">
                <span className="r3-plant-leaves" />
                <span className="r3-plant-pot" />
            </div>
        );
    }
    if (piece.kind === 'shelf') {
        return (
            <div className="r3-shelf" style={{ background: `linear-gradient(160deg, ${c}, #6d5334)` }}>
                <span /><span /><span />
            </div>
        );
    }
    if (piece.kind === 'chair') {
        return (
            <div className="r3-chair" style={{ background: `linear-gradient(160deg, ${c}, #543826)` }}>
                <span className="r3-chair-back" />
            </div>
        );
    }
    return (
        <div className="r3-sofa" style={{ background: `linear-gradient(160deg, ${c}, #4a4d53)` }}>
            <span className="r3-sofa-back" />
            <span className="r3-sofa-arm l" />
            <span className="r3-sofa-arm r" />
        </div>
    );
}

export default function Room3D() {
    const [level, setLevel] = useState(0);
    const [placed, setPlaced] = useState<Placed[]>([]);
    const [drag, setDrag] = useState<{ id: number; dx: number; dz: number } | null>(null);
    const [done, setDone] = useState(false);
    const [points, setPoints] = useState(() => {
        try { return Number(window.localStorage.getItem('room3d-points') || '0') || 0; } catch { return 0; }
    });
    const stage = useRef<HTMLDivElement | null>(null);
    const seq = useRef(1);
    const [prods, setProds] = useState<Prod[]>([]);

    useEffect(() => {
        let alive = true;
        fetch('/products.json')
            .then((r) => r.json())
            .then((j) => { if (alive) setProds(Array.isArray(j.products) ? j.products : []); })
            .catch(() => { if (alive) setProds([]); });
        return () => { alive = false; };
    }, []);

    const lv = LEVELS[level];
    const score = useMemo(() => scoreOf(placed, lv), [placed, lv]);

    useEffect(() => {
        const move = (e: PointerEvent) => {
            if (!drag || !stage.current) return;
            const box = stage.current.getBoundingClientRect();
            if (!box.width) return;
            const x = (e.clientX - box.left) / box.width + drag.dx;
            const z = (e.clientY - box.top) / box.height + drag.dz;
            setPlaced((cur) => cur.map((p) => (p.id === drag.id
                ? { ...p, x: Math.min(0.94, Math.max(0.06, x)), z: Math.min(0.94, Math.max(0.18, z)) }
                : p)));
        };
        const up = () => setDrag(null);
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
        return () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
            window.removeEventListener('pointercancel', up);
        };
    }, [drag]);

    const add = (key: string) => {
        const p = pieceOf(key);
        const id = seq.current;
        seq.current += 1;
        setPlaced((cur) => {
            const spot = SPOTS[cur.length % SPOTS.length];
            return [...cur, { id, key: p.key, x: spot[0], z: spot[1] }];
        });
        setDone(false);
    };

    const remove = (id: number) => setPlaced((cur) => cur.filter((p) => p.id !== id));

    const finish = () => {
        const total = points + score.total;
        setPoints(total);
        try { window.localStorage.setItem('room3d-points', String(total)); } catch { /* ignore */ }
        setDone(true);
    };

    const nextLevel = () => {
        setDone(false);
        setPlaced([]);
        setLevel((i) => Math.min(LEVELS.length - 1, i + 1));
    };

    const sugg = useMemo(() => {
        if (!prods.length) return [] as Prod[];
        const used = placed.map((p) => SUGG_CAT[pieceOf(p.key).kind] || '');
        const out: Prod[] = [];
        for (const word of used) {
            if (!word) continue;
            const hit = prods.find((p) => p.name.includes(word) && !out.some((o) => o.id === p.id));
            if (hit) out.push(hit);
            if (out.length >= 3) break;
        }
        if (out.length < 3) {
            for (const p of prods) {
                if (p.categoryId === '724' && !out.some((o) => o.id === p.id)) out.push(p);
                if (out.length >= 3) break;
            }
        }
        return out.slice(0, 3);
    }, [prods, placed]);

    return (
        <div className="r3-wrap">
            <div className="r3-head">
                <span className="r3-lv">المستوى {lv.id} من {LEVELS.length}</span>
                <span className="r3-pts">نقاطك: {points}</span>
            </div>
            <p className="r3-brief">{lv.brief}</p>

            <div className="r3-stage" ref={stage}>
                <div className="r3-floor" aria-hidden="true">
                    <div className="r3-grid" />
                </div>
                <div className="r3-wall back" aria-hidden="true" />
                <div className="r3-wall side" aria-hidden="true" />
                {placed.map((p) => {
                    const piece = pieceOf(p.key);
                    const depth = 0.6 + (p.z - 0.18) * 0.9;
                    return (
                        <div
                            key={p.id}
                            className="r3-piece"
                            style={{
                                left: `${p.x * 100}%`,
                                top: `${p.z * 100}%`,
                                width: `${(piece.w / ROOM_W) * 100 * depth}%`,
                                zIndex: 10 + Math.round(p.z * 100),
                            }}
                            onPointerDown={(e) => {
                                e.preventDefault();
                                if (!stage.current) return;
                                const box = stage.current.getBoundingClientRect();
                                setDrag({ id: p.id, dx: p.x - (e.clientX - box.left) / box.width, dz: p.z - (e.clientY - box.top) / box.height });
                            }}
                            onDoubleClick={() => remove(p.id)}
                            role="button"
                            tabIndex={0}
                            aria-label={`حرّك ${piece.label}`}
                        >
                            <Furniture piece={piece} />
                            <span className="r3-shadow" aria-hidden="true" />
                        </div>
                    );
                })}
            </div>

            <div className="r3-tray">
                {PIECES.map((p) => (
                    <button key={p.key} type="button" className="r3-tray-btn" onClick={() => add(p.key)}>
                        <span className={`r3-mini ${p.kind}`} style={{ background: p.color }} />
                        {p.label}
                    </button>
                ))}
            </div>

            <div className="r3-bar">
                <span className="r3-bar-fill" style={{ width: `${score.total}%` }} />
            </div>
            <div className="r3-score-row">
                <span>تقييم التنسيق: {score.total} من ١٠٠</span>
                <span className="r3-hint">اسحب القطعة بإيدك عشان تحرّكها، ودوس مرتين عشان تشيلها.</span>
            </div>

            <div className="r3-actions">
                <button type="button" className="store-btn store-btn-ghost" onClick={() => { setPlaced([]); setDone(false); }}>فضّي الغرفة</button>
                <button type="button" className="store-btn store-btn-gold" onClick={finish} disabled={!placed.length}>خلّص التصميم</button>
            </div>

            {done && (
                <div className="r3-win">
                    <span className="r3-win-emoji" aria-hidden="true">🏆</span>
                    <span className="r3-win-title">خلصت المستوى {lv.id}</span>
                    <span className="r3-win-score">تقييمك {score.total} من ١٠٠ {score.total >= lv.target ? '— عدّيت الهدف' : `— الهدف ${lv.target}`}</span>
                    <ul className="r3-parts">
                        {score.parts.map((p) => (
                            <li key={p.label}><span>{p.label}</span><b>{p.got} / {p.max}</b></li>
                        ))}
                    </ul>
                    {sugg.length > 0 && (
                        <>
                            <span className="r3-sugg-h">قطع من المتجر قريبة من اللي صممته</span>
                            <div className="r3-sugg">
                                {sugg.map((p) => (
                                    <Link key={p.id} to={`/product/${p.id}`} onClick={(e) => e.stopPropagation()}>
                                        <img src={p.image} alt={p.name} loading="lazy" />
                                        <span>{p.name}</span>
                                    </Link>
                                ))}
                            </div>
                        </>
                    )}
                    {level < LEVELS.length - 1
                        ? <button type="button" className="store-btn store-btn-gold" onClick={nextLevel}>المستوى اللي بعده</button>
                        : <button type="button" className="store-btn store-btn-gold" onClick={() => { setDone(false); setLevel(0); setPlaced([]); }}>العب من الأول</button>}
                </div>
            )}
        </div>
    );
}
