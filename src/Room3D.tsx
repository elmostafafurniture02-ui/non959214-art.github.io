import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

// لعبة تصميم الغرفة 3D: غرفة بمنظور، كل أنواع أثاث المتجر كخيارات، ألوان حيط وأرضية، ونقاط على التنسيق.
type Kind =
    | 'sofa' | 'bed' | 'kidsbed' | 'wardrobe' | 'dresser' | 'desk' | 'table' | 'coffee'
    | 'rug' | 'lamp' | 'plant' | 'tv' | 'shelf' | 'chair' | 'mirror' | 'curtain';

type Piece = {
    key: string;
    label: string;
    kind: Kind;
    w: number;
    d: number;
    h: number;
    color: string;
    variant?: number;
};

const CATALOG: Piece[] = [
    { key: 'sofa-l', label: 'ركنة زاوية', kind: 'sofa', w: 260, d: 180, h: 85, color: '#6f7378', variant: 2 },
    { key: 'sofa-3', label: 'كنبة ٣ مقاعد', kind: 'sofa', w: 210, d: 90, h: 85, color: '#7d7168' },
    { key: 'sofa-2', label: 'كنبة مقعدين', kind: 'sofa', w: 150, d: 90, h: 82, color: '#8a6f5e', variant: 1 },
    { key: 'bed-king', label: 'سرير كبير', kind: 'bed', w: 190, d: 210, h: 115, color: '#c9bda9' },
    { key: 'bed-single', label: 'سرير مفرد', kind: 'bed', w: 110, d: 200, h: 105, color: '#b9b3a4', variant: 1 },
    { key: 'bed-kids', label: 'سرير أطفال', kind: 'kidsbed', w: 110, d: 170, h: 95, color: '#d9a3a8' },
    { key: 'wardrobe-2', label: 'دولاب درفتين', kind: 'wardrobe', w: 120, d: 60, h: 215, color: '#a8865c', variant: 2 },
    { key: 'wardrobe-3', label: 'دولاب ٣ درفات', kind: 'wardrobe', w: 180, d: 60, h: 215, color: '#c2b09a', variant: 3 },
    { key: 'dresser', label: 'تسريحة', kind: 'dresser', w: 120, d: 50, h: 88, color: '#b7a184' },
    { key: 'desk', label: 'مكتب', kind: 'desk', w: 140, d: 70, h: 76, color: '#8b6a45' },
    { key: 'table-dining', label: 'ترابيزة سفرة', kind: 'table', w: 180, d: 90, h: 76, color: '#8a5a33' },
    { key: 'table-coffee', label: 'ترابيزة قهوة', kind: 'coffee', w: 110, d: 60, h: 42, color: '#9a7a52' },
    { key: 'rug-large', label: 'سجادة كبيرة', kind: 'rug', w: 300, d: 200, h: 2, color: '#b9a074' },
    { key: 'rug-small', label: 'سجادة صغيرة', kind: 'rug', w: 170, d: 110, h: 2, color: '#a9927a', variant: 1 },
    { key: 'lamp-floor', label: 'أباجورة أرضية', kind: 'lamp', w: 45, d: 45, h: 160, color: '#e2cf9f' },
    { key: 'lamp-table', label: 'أباجورة كومودينو', kind: 'lamp', w: 30, d: 30, h: 55, color: '#e8d9b4', variant: 1 },
    { key: 'plant-big', label: 'نبات كبير', kind: 'plant', w: 60, d: 60, h: 140, color: '#4c7a46' },
    { key: 'plant-small', label: 'نبات صغير', kind: 'plant', w: 35, d: 35, h: 70, color: '#5f9553', variant: 1 },
    { key: 'tv-unit', label: 'وحدة تلفزيون', kind: 'tv', w: 200, d: 45, h: 120, color: '#6d5b47' },
    { key: 'shelf', label: 'رفوف', kind: 'shelf', w: 90, d: 35, h: 180, color: '#9a7a52' },
    { key: 'chair', label: 'كرسي', kind: 'chair', w: 55, d: 55, h: 92, color: '#7a5236' },
    { key: 'mirror', label: 'مرآة', kind: 'mirror', w: 70, d: 10, h: 180, color: '#c9a96a' },
    { key: 'curtain', label: 'ستارة', kind: 'curtain', w: 200, d: 12, h: 230, color: '#cbb99a' },
];

const WALLS: [string, string][] = [
    ['#efe9df', 'أوف وايت'],
    ['#e2d3bf', 'بيج'],
    ['#cfd8d1', 'أخضر باهت'],
    ['#ded3d9', 'وردي باهت'],
    ['#c8d2dd', 'أزرق باهت'],
    ['#8f887a', 'رمادي دافئ'],
];

const FLOORS: [string, string][] = [
    ['#8a5a33', 'باركيه'],
    ['#b9a074', 'خشب فاتح'],
    ['#d6d2ca', 'سيراميك'],
    ['#6f6a63', 'رمادي'],
    ['#3f3a34', 'بني غامق'],
    ['#c9bfa8', 'رخام بيج'],
];

const SPOTS: [number, number][] = [[0.5, 0.78], [0.24, 0.62], [0.76, 0.62], [0.86, 0.86], [0.14, 0.86], [0.5, 0.5], [0.66, 0.94], [0.34, 0.94]];
const ROOM_W = 520;

type Placed = { id: number; key: string; x: number; z: number; rot: number };

type Level = { id: number; title: string; brief: string; target: number; need: Kind[] };

const LEVELS: Level[] = [
    { id: 1, title: 'غرفة نوم', brief: 'جهّز غرفة نوم: سرير ودولاب وتسريحة، وسيب مساحة للمشي.', target: 60, need: ['bed', 'wardrobe', 'dresser'] },
    { id: 2, title: 'ركنة', brief: 'ركنة مريحة: كنبة وترابيزة قهوة وسجادة ونبات وإضاءة.', target: 72, need: ['sofa', 'coffee', 'rug', 'lamp'] },
    { id: 3, title: 'سفرة', brief: 'سفرة للعيلة: ترابيزة سفرة و٤ كراسي على الأقل وسجادة.', target: 80, need: ['table', 'chair', 'rug'] },
];

function pieceOf(key: string) {
    return CATALOG.find((p) => p.key === key) || CATALOG[0];
}

function scoreOf(placed: Placed[], level: Level) {
    if (!placed.length) return { total: 0, parts: [] as { label: string; got: number; max: number }[] };
    const used = new Set(placed.map((p) => pieceOf(p.key).kind));
    const variety = Math.min(used.size, 5) * 5;
    const count = Math.min(placed.length, 6) * 4;
    const cx = placed.reduce((s, p) => s + p.x, 0) / placed.length;
    const cz = placed.reduce((s, p) => s + p.z, 0) / placed.length;
    const drift = Math.hypot(cx - 0.5, cz - 0.6);
    const balance = Math.max(0, Math.round(22 - drift * 55));
    let crowd = 0;
    for (let i = 0; i < placed.length; i += 1) {
        for (let j = i + 1; j < placed.length; j += 1) {
            if (Math.hypot(placed[i].x - placed[j].x, placed[i].z - placed[j].z) < 0.11) crowd += 1;
        }
    }
    const space = Math.max(0, 18 - crowd * 6);
    const needOk = level.need.every((k) => used.has(k));
    const chairs = placed.filter((p) => pieceOf(p.key).kind === 'chair').length;
    const chairsOk = level.id === 3 ? (chairs >= 4 ? 12 : chairs * 3) : 0;
    const parts = [
        { label: 'تنوّع القطع', got: variety, max: 25 },
        { label: 'عدد القطع', got: count, max: 24 },
        { label: 'التوازن', got: balance, max: 22 },
        { label: 'مساحة فاضية', got: space, max: 18 },
        { label: level.id === 3 ? 'كراسي السفرة' : 'قطع المستوى', got: level.id === 3 ? chairsOk : (needOk ? 15 : 0), max: level.id === 3 ? 12 : 15 },
    ];
    const total = Math.min(100, parts.reduce((s, p) => s + p.got, 0));
    return { total, parts };
}

function Furniture({ piece }: { piece: Piece }) {
    const c = piece.color;
    const v = piece.variant || 0;
    switch (piece.kind) {
        case 'rug':
            return <div className={`r3-rug${v ? ' small' : ''}`} style={{ ['--c' as any]: c }} />;
        case 'sofa':
            return (
                <div className={`r3-sofa${v === 2 ? ' l-shape' : ''}`} style={{ ['--c' as any]: c }}>
                    <span className="r3-face top" />
                    <span className="r3-face back" />
                    <span className="r3-face seat" />
                    <span className="r3-face arm l" />
                    <span className="r3-face arm r" />
                    <span className="r3-cushion" /><span className="r3-cushion b" />
                    <span className="r3-leg l" /><span className="r3-leg r" />
                </div>
            );
        case 'bed':
        case 'kidsbed':
            return (
                <div className={`r3-bed${piece.kind === 'kidsbed' ? ' kids' : ''}${v ? ' single' : ''}`} style={{ ['--c' as any]: c }}>
                    <span className="r3-face head" />
                    <span className="r3-face mattress" />
                    <span className="r3-face quilt" />
                    <span className="r3-pillow" /><span className="r3-pillow b" />
                    <span className="r3-leg l" /><span className="r3-leg r" />
                </div>
            );
        case 'wardrobe':
            return (
                <div className="r3-wardrobe" style={{ ['--c' as any]: c }}>
                    <span className="r3-face body" />
                    {Array.from({ length: v || 2 }, (_, i) => (
                        <span key={i} className="r3-door" style={{ right: `${(i * 100) / (v || 2)}%`, width: `${100 / (v || 2)}%` }} />
                    ))}
                </div>
            );
        case 'dresser':
            return (
                <div className="r3-dresser" style={{ ['--c' as any]: c }}>
                    <span className="r3-face body" />
                    <span className="r3-drawer" /><span className="r3-drawer b" />
                    <span className="r3-mirror" />
                </div>
            );
        case 'desk':
            return (
                <div className="r3-desk" style={{ ['--c' as any]: c }}>
                    <span className="r3-face top" />
                    <span className="r3-leg l" /><span className="r3-leg r" />
                </div>
            );
        case 'table':
        case 'coffee':
            return (
                <div className={`r3-table${piece.kind === 'coffee' ? ' low' : ''}`} style={{ ['--c' as any]: c }}>
                    <span className="r3-face top" />
                    <span className="r3-leg l" /><span className="r3-leg r" />
                </div>
            );
        case 'lamp':
            return (
                <div className={`r3-lamp${v ? ' small' : ''}`} style={{ ['--c' as any]: c }}>
                    <span className="r3-shade" /><span className="r3-pole" /><span className="r3-foot" />
                </div>
            );
        case 'plant':
            return (
                <div className={`r3-plant${v ? ' small' : ''}`}>
                    <span className="r3-leaves" style={{ ['--c' as any]: c }} /><span className="r3-pot" />
                </div>
            );
        case 'tv':
            return (
                <div className="r3-tv" style={{ ['--c' as any]: c }}>
                    <span className="r3-face unit" />
                    <span className="r3-screen" />
                </div>
            );
        case 'shelf':
            return (
                <div className="r3-shelfbox" style={{ ['--c' as any]: c }}>
                    <span className="r3-face body" />
                    <span className="r3-bar" /><span className="r3-bar b" /><span className="r3-bar c" />
                </div>
            );
        case 'chair':
            return (
                <div className="r3-chair" style={{ ['--c' as any]: c }}>
                    <span className="r3-face seat" />
                    <span className="r3-face back" />
                    <span className="r3-leg l" /><span className="r3-leg r" />
                </div>
            );
        case 'mirror':
            return (
                <div className="r3-mirrorbox" style={{ ['--c' as any]: c }}>
                    <span className="r3-glass" />
                </div>
            );
        default:
            return (
                <div className="r3-curtain" style={{ ['--c' as any]: c }}>
                    <span /><span /><span /><span />
                </div>
            );
    }
}

export default function Room3D() {
    const [level, setLevel] = useState(0);
    const [placed, setPlaced] = useState<Placed[]>([]);
    const [drag, setDrag] = useState<{ id: number; dx: number; dz: number } | null>(null);
    const [done, setDone] = useState(false);
    const [wall, setWall] = useState(0);
    const [floor, setFloor] = useState(0);
    const [points, setPoints] = useState(() => {
        try { return Number(window.localStorage.getItem('room3d-points') || '0') || 0; } catch { return 0; }
    });
    const [prods, setProds] = useState<{ id: string; name: string; image: string; categoryId: string }[]>([]);
    const stage = useRef<HTMLDivElement | null>(null);
    const seq = useRef(1);

    const lv = LEVELS[level];
    const score = useMemo(() => scoreOf(placed, lv), [placed, lv]);

    useEffect(() => {
        let alive = true;
        fetch('/products.json')
            .then((r) => r.json())
            .then((j) => { if (alive) setProds(Array.isArray(j.products) ? j.products : []); })
            .catch(() => { if (alive) setProds([]); });
        return () => { alive = false; };
    }, []);

    useEffect(() => {
        const move = (e: PointerEvent) => {
            if (!drag || !stage.current) return;
            const box = stage.current.getBoundingClientRect();
            if (!box.width) return;
            const x = (e.clientX - box.left) / box.width + drag.dx;
            const z = (e.clientY - box.top) / box.height + drag.dz;
            setPlaced((cur) => cur.map((p) => {
                if (p.id !== drag.id) return p;
                const wide = pieceOf(p.key).kind === 'rug' || pieceOf(p.key).kind === 'sofa' || pieceOf(p.key).kind === 'bed';
                return { ...p, x: Math.min(wide ? 0.8 : 0.93, Math.max(wide ? 0.2 : 0.07, x)), z: Math.max(0.24, Math.min(0.86, z)) };
            }));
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
            return [...cur, { id, key: p.key, x: spot[0], z: spot[1], rot: 0 }];
        });
        setDone(false);
    };

    const rotate = (id: number) => setPlaced((cur) => cur.map((p) => (p.id === id ? { ...p, rot: (p.rot + 45) % 360 } : p)));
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
        if (!prods.length) return [];
        const usedKinds = new Set(placed.map((p) => pieceOf(p.key).kind));
        const cats = new Set<string>();
        if (usedKinds.has('bed') || usedKinds.has('wardrobe') || usedKinds.has('dresser')) cats.add('722');
        if (usedKinds.has('sofa')) cats.add('724');
        if (usedKinds.has('table')) cats.add('721');
        if (usedKinds.has('desk') || usedKinds.has('shelf')) cats.add('728');
        const out: { id: string; name: string; image: string }[] = [];
        for (const p of prods) {
            if (cats.has(p.categoryId) && !out.some((o) => o.id === p.id)) out.push(p);
            if (out.length >= 3) break;
        }
        return out;
    }, [prods, placed]);

    return (
        <div className="r3-wrap">
            <div className="r3-head">
                <span className="r3-lv">المستوى {lv.id} من {LEVELS.length} — {lv.title}</span>
                <span className="r3-pts">نقاطك: {points}</span>
            </div>
            <p className="r3-brief">{lv.brief}</p>

            <div
                className="r3-stage"
                ref={stage}
                style={{ ['--wall' as any]: WALLS[wall][0], ['--floor' as any]: FLOORS[floor][0] }}
            >
                <div className="r3-floor" aria-hidden="true"><div className="r3-grid" /></div>
                <div className="r3-wall back" aria-hidden="true"><span className="r3-skirting" /></div>
                <div className="r3-wall side" aria-hidden="true" />
                <div className="r3-art" aria-hidden="true" />
                {placed.map((p) => {
                    const piece = pieceOf(p.key);
                    const depth = 0.6 + (p.z - 0.2) * 0.55;
                    return (
                        <div
                            key={p.id}
                            className={`r3-piece k-${piece.kind}`}
                            style={{
                                left: `${p.x * 100}%`,
                                top: `${p.z * 100}%`,
                                width: `${(piece.w / ROOM_W) * 100 * depth * 0.82}%`,
                                aspectRatio: `${piece.w} / ${Math.max(piece.kind === 'rug' ? piece.d : piece.h, 6)}`,
                                transform: piece.kind === 'rug' ? 'translate(-50%, -50%)' : `translate(-50%, -100%) rotate(${p.rot * 0.12}deg)`,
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

            <div className="r3-colors">
                <div className="r3-color-row">
                    <span className="r3-color-lbl">لون الحيطة</span>
                    {WALLS.map(([hex, name], i) => (
                        <button key={hex} type="button" className={`r3-swatch${wall === i ? ' on' : ''}`} style={{ background: hex }} onClick={() => setWall(i)} aria-label={name} />
                    ))}
                </div>
                <div className="r3-color-row">
                    <span className="r3-color-lbl">لون الأرضية</span>
                    {FLOORS.map(([hex, name], i) => (
                        <button key={hex} type="button" className={`r3-swatch${floor === i ? ' on' : ''}`} style={{ background: hex }} onClick={() => setFloor(i)} aria-label={name} />
                    ))}
                </div>
            </div>

            <div className="r3-tray">
                {CATALOG.map((p) => (
                    <button key={p.key} type="button" className="r3-tray-btn" onClick={() => add(p.key)}>
                        <span className={`r3-mini ${p.kind}`} style={{ background: p.color }} />
                        {p.label}
                    </button>
                ))}
            </div>

            <div className="r3-score-bar"><span className="r3-score-fill" style={{ width: `${score.total}%` }} /></div>
            <div className="r3-score-row">
                <span>تقييم التنسيق: {score.total} من ١٠٠</span>
                <span className="r3-hint">اسحب القطعة عشان تحرّكها، دوس مرتين عشان تشيلها.</span>
            </div>

            <div className="r3-actions">
                <button type="button" className="store-btn store-btn-ghost" onClick={() => { setPlaced([]); setDone(false); }}>فضّي الغرفة</button>
                <button type="button" className="store-btn store-btn-gold" onClick={finish} disabled={!placed.length}>خلّص التصميم</button>
            </div>

            {placed.length > 0 && (
                <div className="r3-manage">
                    {placed.map((p) => {
                        const piece = pieceOf(p.key);
                        return (
                            <span key={p.id} className="r3-chip">
                                {piece.label}
                                <button type="button" onClick={() => rotate(p.id)} aria-label="لِف القطعة">↻</button>
                                <button type="button" onClick={() => remove(p.id)} aria-label="شيل القطعة">✕</button>
                            </span>
                        );
                    })}
                </div>
            )}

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
