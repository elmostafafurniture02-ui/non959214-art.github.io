# -*- coding: utf-8 -*-
"""لعبة «الاختلافات الخمسة» — نسخة اللوجو.

مش بنعدّل الصورة نفسها. كل مرحلة صورة واحدة نضيفة، وعليها ٥ لوجوهات من لوجو
المتجر في أماكن وأحجام مختلفة. أول خمس مراحل اللوجو كبير وأماكنه أوضح، وبعد
كده بيصغر وبيتخبّى أكتر.

بيقرا الصور اللي اتولدت قبل كده في docs/differences.json (نسخة a) وبيعيد كتابة
الملف بالشكل الجديد: {id, cat, img, spots:[{x, y, s}]}.

الاستخدام: python3 scripts/gen-diff-spots.py
"""
import json
import os
import random

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'docs', 'differences.json')
COLS, ROWS = 5, 4


def size_for(idx):
    """حجم اللوجو كنسبة من عرض الصورة."""
    if idx < 5:
        return 0.086
    if idx < 15:
        return 0.068
    if idx < 35:
        return 0.056
    if idx < 60:
        return 0.048
    return 0.041


def spots_for(idx, count=5):
    rnd = random.Random(9001 + idx * 37)
    easy = idx < 5
    cells = [(c, r) for r in range(ROWS) for c in range(COLS)]
    rnd.shuffle(cells)
    if not easy:
        # في المراحل الصعبة منسيبش النص، العين بتروح عليه الأول
        cells.sort(key=lambda cr: 0 if abs((cr[0] + 0.5) / COLS - 0.5) < 0.13 and abs((cr[1] + 0.5) / ROWS - 0.5) < 0.15 else 1)
    s = size_for(idx)
    out = []
    for c, r in cells:
        if len(out) >= count:
            break
        jx = rnd.uniform(0.18, 0.82)
        jy = rnd.uniform(0.18, 0.82)
        x = (c + jx) / COLS
        y = (r + jy) / ROWS
        # اللوجو ما يخرجش بره الصورة
        if x - s / 2 < 0.03 or x + s / 2 > 0.97 or y - s / 2 * 0.7 < 0.03 or y + s / 2 * 0.7 > 0.97:
            continue
        if any(abs(x - o['x']) < s * 1.5 and abs(y - o['y']) < s * 1.1 for o in out):
            continue
        out.append({'x': round(x, 4), 'y': round(y, 4), 's': round(s, 4)})
    return out


def main():
    with open(SRC, encoding='utf-8') as f:
        data = json.load(f)
    levels = data.get('levels', data)
    out = []
    for i, lv in enumerate(levels):
        img = lv.get('a') or lv.get('img')
        spots = spots_for(i)
        if len(spots) < 5:
            # احتياطي: لو المسافات ضيقت، نوسّع الشبكة ونعيد
            for attempt in range(6):
                spots = spots_for(i + 1000 + attempt)
                if len(spots) >= 5:
                    break
        out.append({'id': lv['id'], 'cat': lv['cat'], 'img': img, 'spots': spots})
    with open(SRC, 'w', encoding='utf-8') as f:
        json.dump({'levels': out}, f, ensure_ascii=False)
    print('levels', len(out), 'spots/level', [len(x['spots']) for x in out[:5]])
    print('sample', json.dumps(out[0]['spots'], ensure_ascii=False))


if __name__ == '__main__':
    main()
