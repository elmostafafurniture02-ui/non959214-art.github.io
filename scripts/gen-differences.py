# -*- coding: utf-8 -*-
"""لعبة «الاختلافات الخمسة»: بتولّد من صور المتجر نسخة معدّلة فيها ٥ اختلافات،
وبتكتب docs/differences.json بنقط الاختلافات (نِسَب من عرض/طول الصورة).

كل قسم بياخد ١٠ صور، والترتيب بيبدّل بين الأقسام (كل ١٠ مراحل فيهم قسم من كل
قسم مرة واحدة). أول ١٠ مراحل سهلة جدًا، وبعد كده الصعوبة بتزيد شوية شوية لحد
آخر مرحلة (الاختلافات بتصغر وتبقى أهدى).

الاستخدام: python3 scripts/gen-differences.py
"""
import json
import os
import random
import shutil

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, 'docs', 'photos', 'diff')
OUT_JSON = os.path.join(ROOT, 'docs', 'differences.json')
W, H = 800, 600          # 4:3
COLS, ROWS = 5, 4        # شبكة اختيار مكان الاختلاف
PER_CAT = 10
EASY_LEVELS = 10         # أول كام مرحلة تبقى سهلة جدًا


def load_products():
    with open(os.path.join(ROOT, 'docs', 'products.json'), encoding='utf-8') as f:
        return json.load(f)['products']


def crop43(im):
    w, h = im.size
    target = W / H
    if w / h > target:
        nw = int(h * target)
        box = ((w - nw) // 2, 0, (w - nw) // 2 + nw, h)
    else:
        nh = int(w / target)
        box = (0, (h - nh) // 2, w, (h - nh) // 2 + nh)
    return im.crop(box).resize((W, H), Image.LANCZOS)


def feather_mask(size, radius):
    m = Image.new('L', size, 0)
    d = ImageDraw.Draw(m)
    d.ellipse([0, 0, size[0] - 1, size[1] - 1], fill=255)
    return m.filter(ImageFilter.GaussianBlur(radius))


def hue_shift(region, amount=30):
    """تغيير لون حاجة ملونة في الصورة (وسادة/خشب/ستارة) من غير ما تبان بقعة."""
    hsv = region.convert('HSV')
    h, s, v = hsv.split()
    h = h.point(lambda x: (x + amount) % 256)
    out = Image.merge('HSV', (h, s, v)).convert('RGB')
    # القناع بيرش اللون على الأماكن المشبعة بس، فالحيطة الفاتحة تفضل زي ما هي
    m = s.point(lambda x: 255 if x > 70 else 0).filter(ImageFilter.GaussianBlur(3))
    return Image.composite(out, region, m)


def desat(region, keep=0.15):
    """بيشيل لون الحاجة (وسادة/ستارة) وبيسيبها رمادي: تغيير لون واضح وبيدي إحساس طبيعي."""
    hsv = region.convert('HSV')
    h, s, v = hsv.split()
    s = s.point(lambda x: int(x * keep))
    return Image.merge('HSV', (h, s, v)).convert('RGB')


def clone_from(base, box, rng):
    """بينقل حتة من نفس الصورة على مكان تاني: حاجة بتظهر أو بتختفي، ونسيج الصورة بيفضل طبيعي."""
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    for _ in range(24):
        dx = rng.choice([-1, 1]) * int(w * rng.uniform(1.2, 2.4))
        dy = rng.choice([-1, 0, 1]) * int(h * rng.uniform(0, 1.2))
        sx0, sy0 = x0 + dx, y0 + dy
        if sx0 < 0 or sy0 < 0 or sx0 + w > W or sy0 + h > H:
            continue
        return base.crop((sx0, sy0, sx0 + w, sy0 + h))
    return base.crop(box)


def tone(base, box, factor):
    return ImageEnhance.Brightness(base.crop(box).copy()).enhance(factor)


def blur_patch(base, box, radius=3.0):
    return base.crop(box).filter(ImageFilter.GaussianBlur(radius))


def mirror(base, box):
    return base.crop(box).transpose(Image.FLIP_LEFT_RIGHT)


def patch_score(orig, new, mask):
    """معدّل الفرق بين الحتة الأصلية والنسخة المعدّلة (٠ = مفيش اختلاف خالص)."""
    diff = ImageChops.difference(orig.convert('RGB'), new.convert('RGB')).convert('L')
    hist = diff.histogram(mask=mask)
    total = sum(hist)
    if not total:
        return 0.0
    return sum(i * v for i, v in enumerate(hist)) / total


def level_difficulty(i, n):
    """درجة الصعوبة من ٠ (سهلة جدًا) لـ ١ (أصعب مرحلة)."""
    if i < EASY_LEVELS:
        return 0.0                                              # أول ١٠: سهلة جدًا
    span = max(1, n - 1 - EASY_LEVELS)
    return 0.10 + ((i - EASY_LEVELS) / span) * 0.90             # ٠.١٠ → ١.٠ بالتدريج


def build_pair(src_path, seed, t=0.5):
    """t = صعوبة المرحلة: كل ما t تكبر الاختلافات بتصغر وتبقى أهدى."""
    rng = random.Random(seed)
    im = Image.open(src_path).convert('RGB')
    a = crop43(im)
    b = a.copy()

    cells = [(c, r) for c in range(COLS) for r in range(ROWS)]
    rng.shuffle(cells)
    picks = cells[:5]

    pw_frac = 0.22 - 0.13 * t          # ٠.٢٢ من العرض (سهل جدًا) → ٠.٠٩ (صعب)
    hue_amt = int(round(45 - 19 * t))
    desat_keep = 0.10 + 0.45 * t
    bright_f = 1.60 - 0.32 * t
    blur_r = 5.0 - 3.0 * t
    need = 42.0 - 32.0 * t             # لازم الاختلاف يبان بدرجة معيّنة على الأقل
    easiest = t < 0.12                 # المراحل السهلة: ناخد أوضح اختلاف ممكن

    if t < 0.12:
        op_pool = ['clone', 'desat', 'bright', 'clone']   # حاجات واضحة جدًا وطبيعية
    elif t < 0.65:
        op_pool = ['hue', 'clone', 'bright', 'blur', 'desat']
    else:
        op_pool = ['hue', 'clone', 'mirror', 'bright', 'blur', 'desat']
    rng.shuffle(op_pool)

    cw, ch = W // COLS, H // ROWS
    points = []
    used = []
    for i, (c, r) in enumerate(picks):
        chosen = None
        best = None
        for attempt in range(45):
            pw = int(W * (pw_frac + rng.uniform(-0.012, 0.012)))
            ph = int(pw * rng.uniform(0.8, 1.0))
            cx = c * cw + rng.randint(0, max(0, cw - pw))
            cy = r * ch + rng.randint(0, max(0, ch - ph))
            box = (cx, cy, cx + pw, cy + ph)
            if any(abs(cx + pw / 2 - ux) < pw and abs(cy + ph / 2 - uy) < ph for ux, uy in used):
                continue
            op = op_pool[(i + attempt) % len(op_pool)]
            if op == 'hue':
                new = hue_shift(b.crop(box), hue_amt)
            elif op == 'clone':
                new = clone_from(a, box, rng)
            elif op == 'mirror':
                new = mirror(a, box)
            elif op == 'desat':
                new = desat(b.crop(box), desat_keep)
            elif op == 'bright':
                new = tone(b, box, bright_f)
            else:
                new = blur_patch(b, box, blur_r)
            mask = feather_mask((pw, ph), max(4, pw // 14))
            score = patch_score(a.crop(box), new, mask)
            if best is None or score > best[0]:
                best = (score, box, new, mask)
            if score >= need and not easiest:
                chosen = (box, new, mask)
                break
        if easiest and best is not None:
            chosen = best[1:]
        if chosen is None:
            # مفيش حتة واضحة بالدرجة المطلوبة: نفتّح حتة قوية عشان الاختلاف يبان أكيد
            pw = int(W * 0.13)
            ph = int(pw * 0.9)
            cx = c * cw + max(0, (cw - pw) // 2)
            cy = r * ch + max(0, (ch - ph) // 2)
            box = (cx, cy, cx + pw, cy + ph)
            new = tone(b, box, 1.45 + (1.0 - t) * 0.3)
            mask = feather_mask((pw, ph), max(4, pw // 14))
            chosen = (box, new, mask)
        box, new, mask = chosen
        cx, cy = box[0], box[1]
        pw, ph = box[2] - box[0], box[3] - box[1]
        b.paste(new, (cx, cy), mask)
        used.append((cx + pw / 2, cy + ph / 2))
        points.append({
            'x': round((cx + pw / 2) / W, 4),
            'y': round((cy + ph / 2) / H, 4),
            'r': round(max(0.075, (pw / W) * 0.62), 4),
        })
    return a, b, points


def interleave(per_cat, rng):
    """كل ١٠ مراحل فيهم صورة من كل قسم مرة واحدة، بترتيب أقسام مختلف كل مرة."""
    cats = list(per_cat.keys())
    out = []
    for k in range(PER_CAT):
        order = cats[:]
        rng.shuffle(order)
        for cat in order:
            if k < len(per_cat[cat]):
                out.append(per_cat[cat][k])
    return out


def main():
    products = load_products()
    by_cat = {}
    for p in products:
        by_cat.setdefault(p['categoryId'], []).append(p)

    if os.path.isdir(OUT_DIR):
        shutil.rmtree(OUT_DIR)
    os.makedirs(OUT_DIR)

    per_cat = {}
    for cat, items_cat in sorted(by_cat.items()):
        # الأحدث الأول، وبعدين عيّنة عشوائية ثابتة
        items_cat = sorted(items_cat, key=lambda p: -int(''.join(ch for ch in p['id'] if ch.isdigit()) or 0))
        pool = items_cat[:80]
        rng = random.Random(f'cat-{cat}')
        chosen = [p for p in rng.sample(pool, min(PER_CAT, len(pool)))
                  if os.path.isfile(os.path.join(ROOT, 'docs', p['image'].lstrip('/')))]
        per_cat[cat] = chosen

    queue = interleave(per_cat, random.Random('levels'))
    total = len(queue)

    levels = []
    for i, p in enumerate(queue):
        src = os.path.join(ROOT, 'docs', p['image'].lstrip('/'))
        seed = int(''.join(ch for ch in p['id'] if ch.isdigit()) or 0) * 7 + 13
        t = level_difficulty(i, total)
        a, b, points = build_pair(src, seed, t)
        key = p['id']
        a.save(os.path.join(OUT_DIR, f'{key}-a.jpg'), 'JPEG', quality=82, optimize=True)
        b.save(os.path.join(OUT_DIR, f'{key}-b.jpg'), 'JPEG', quality=82, optimize=True)
        levels.append({
            'id': key,
            'cat': p['categoryId'],
            'a': f'/photos/diff/{key}-a.jpg',
            'b': f'/photos/diff/{key}-b.jpg',
            'points': points,
            'd': round(t, 3),
        })

    # صورة غلاف لبوابة التجارب
    if levels:
        first = levels[0]
        Image.open(os.path.join(ROOT, 'docs', first['b'].lstrip('/'))).save(
            os.path.join(OUT_DIR, 'cover.jpg'), 'JPEG', quality=84, optimize=True)

    with open(OUT_JSON, 'w', encoding='utf-8') as f:
        json.dump({'levels': levels}, f, ensure_ascii=False, separators=(',', ':'))
    print(f'gen-differences: {len(levels)} مستوى، {len(os.listdir(OUT_DIR))} صورة')


if __name__ == '__main__':
    main()
