# -*- coding: utf-8 -*-
"""لعبة «الاختلافات الخمسة»: بتولّد من صور المتجر نسخة معدّلة فيها ٥ اختلافات،
وبتكتب docs/differences.json بنقط الاختلافات (نِسَب من عرض/طول الصورة).

كل قسم بياخد ١٠ صور، والترتيب النهائي مخلوط بين الأقسام.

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


def hue_shift(region):
    """تغيير لون حاجة ملونة في الصورة (وسادة/خشب/ستارة) من غير ما تبان بقعة."""
    hsv = region.convert('HSV')
    h, s, v = hsv.split()
    h = h.point(lambda x: (x + 30) % 256)
    out = Image.merge('HSV', (h, s, v)).convert('RGB')
    # القناع بيرش اللون على الأماكن المشبعة بس، فالحيطة الفاتحة تفضل زي ما هي
    m = s.point(lambda x: 255 if x > 70 else 0).filter(ImageFilter.GaussianBlur(3))
    return Image.composite(out, region, m)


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


def blur_patch(base, box):
    return base.crop(box).filter(ImageFilter.GaussianBlur(3))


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


def build_pair(src_path, seed):
    rng = random.Random(seed)
    im = Image.open(src_path).convert('RGB')
    a = crop43(im)
    b = a.copy()

    cells = [(c, r) for c in range(COLS) for r in range(ROWS)]
    rng.shuffle(cells)
    picks = cells[:5]

    cw, ch = W // COLS, H // ROWS
    ops = ['hue', 'clone', 'mirror', 'bright', 'blur']
    rng.shuffle(ops)

    points = []
    used = []
    for i, (c, r) in enumerate(picks):
        chosen = None
        for attempt in range(40):
            pw = int(W * rng.uniform(0.10, 0.15))
            ph = int(pw * rng.uniform(0.8, 1.0))
            cx = c * cw + rng.randint(0, max(0, cw - pw))
            cy = r * ch + rng.randint(0, max(0, ch - ph))
            box = (cx, cy, cx + pw, cy + ph)
            if any(abs(cx + pw / 2 - ux) < pw and abs(cy + ph / 2 - uy) < ph for ux, uy in used):
                continue
            op = ops[(i + attempt) % len(ops)]
            if op == 'hue':
                new = hue_shift(b.crop(box))
            elif op == 'clone':
                new = clone_from(a, box, rng)
            elif op == 'mirror':
                new = mirror(a, box)
            elif op == 'bright':
                new = tone(b, box, 1.35)
            else:
                new = blur_patch(b, box)
            mask = feather_mask((pw, ph), max(4, pw // 14))
            score = patch_score(a.crop(box), new, mask)
            if score >= (9.0 if op == 'blur' else 12.0):
                chosen = (box, op, new, mask, score)
                break
        if chosen is None:
            # مفيش حتة واضحة: نفتّح حتة قوية عشان الاختلاف يبان أكيد
            pw = int(W * 0.13)
            ph = int(pw * 0.9)
            cx = c * cw + max(0, (cw - pw) // 2)
            cy = r * ch + max(0, (ch - ph) // 2)
            box = (cx, cy, cx + pw, cy + ph)
            new = tone(b, box, 1.45)
            mask = feather_mask((pw, ph), max(4, pw // 14))
            chosen = (box, 'bright', new, mask, patch_score(a.crop(box), new, mask))
        box, op, new, mask, _score = chosen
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


def main():
    products = load_products()
    by_cat = {}
    for p in products:
        by_cat.setdefault(p['categoryId'], []).append(p)

    if os.path.isdir(OUT_DIR):
        shutil.rmtree(OUT_DIR)
    os.makedirs(OUT_DIR)

    items = []
    for cat, items_cat in sorted(by_cat.items()):
        # الأحدث الأول، وبعدين عيّنة عشوائية ثابتة
        items_cat = sorted(items_cat, key=lambda p: -int(''.join(ch for ch in p['id'] if ch.isdigit()) or 0))
        pool = items_cat[:80]
        rng = random.Random(f'cat-{cat}')
        chosen = rng.sample(pool, min(PER_CAT, len(pool)))
        for p in chosen:
            src = os.path.join(ROOT, 'docs', p['image'].lstrip('/'))
            if not os.path.isfile(src):
                continue
            seed = int(''.join(ch for ch in p['id'] if ch.isdigit()) or 0) * 7 + 13
            a, b, points = build_pair(src, seed)
            key = p['id']
            a_path = os.path.join(OUT_DIR, f'{key}-a.jpg')
            b_path = os.path.join(OUT_DIR, f'{key}-b.jpg')
            a.save(a_path, 'JPEG', quality=82, optimize=True)
            b.save(b_path, 'JPEG', quality=82, optimize=True)
            items.append({
                'id': key,
                'cat': cat,
                'a': f'/photos/diff/{key}-a.jpg',
                'b': f'/photos/diff/{key}-b.jpg',
                'points': points,
            })

    # صورة غلاف لبوابة التجارب (ثابتة مهما اتغير ترتيب المراحل)
    if items:
        first = items[0]
        Image.open(os.path.join(ROOT, 'docs', first['b'].lstrip('/'))).save(
            os.path.join(OUT_DIR, 'cover.jpg'), 'JPEG', quality=84, optimize=True)

    order = random.Random('levels').sample(items, len(items))
    with open(OUT_JSON, 'w', encoding='utf-8') as f:
        json.dump({'levels': order}, f, ensure_ascii=False, separators=(',', ':'))
    print(f'gen-differences: {len(order)} مستوى، {len(os.listdir(OUT_DIR))} صورة')


if __name__ == '__main__':
    main()
