#!/usr/bin/env python3
# شريط التحميل أسفل الفيديو: نفس شريط صورة المنتج بالظبط (خلفية سوداء ٤٣٪، لوجو المتجر،
# رقم الواتس، كود الموديل). بيتولد صورة PNG بنفس عرض الفيديو وارتفاع الشريط،
# وgen-clip-dl بيحطها فوق آخر الفيديو في نسخة التحميل بس.
#
# الاستخدام: clip-bar.py --w 720 --h 104 --code MOS2048 --logo logo.webp --out bar.png
import argparse
import sys

from PIL import Image, ImageDraw, ImageFont

BAR_REF_W = 720
BAR_REF_H = 104
PHONE = '01099146879'
GOLD = (212, 184, 127, 255)
WHITE = (255, 255, 255, 255)


def load_font(px):
    for path in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
                 '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
        try:
            return ImageFont.truetype(path, max(6, int(round(px))))
        except Exception:
            continue
    return ImageFont.load_default()


def tw(draw, text, font):
    box = draw.textbbox((0, 0), text, font=font)
    return box[2] - box[0]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--w', type=int, required=True)
    ap.add_argument('--h', type=int, required=True)
    ap.add_argument('--code', required=True)
    ap.add_argument('--logo', required=True)
    ap.add_argument('--out', required=True)
    a = ap.parse_args()

    W, H = a.w, a.h
    lg = Image.open(a.logo).convert('RGBA')

    probe = ImageDraw.Draw(Image.new('RGBA', (8, 8)))

    def metrics(s):
        logo_h = 66 * s
        logo_w = lg.width * (logo_h / lg.height) if lg.height else 0
        f_phone = load_font(34 * s)
        f_code = load_font(30 * s)
        need = (logo_w + 26 * s if lg.width else 0) + tw(probe, PHONE, f_phone) + 28 * s + tw(probe, a.code, f_code) + 44 * s
        return logo_h, logo_w, f_phone, f_code, need

    s = H / BAR_REF_H
    for _ in range(4):
        m = metrics(s)
        if m[4] <= W * 0.94:
            break
        s = s * ((W * 0.94) / m[4])
    logo_h, logo_w, f_phone, f_code, _ = metrics(s)

    bar = Image.new('RGBA', (W, max(2, H)), (0, 0, 0, 110))  # أسود شفاف ٤٣٪
    d = ImageDraw.Draw(bar)
    mid = H / 2

    x = W - 22 * s
    if logo_w:
        lh = max(1, int(round(logo_h)))
        lw = max(1, int(round(logo_w)))
        logo = lg.resize((lw, lh), Image.LANCZOS)
        bar.alpha_composite(logo, (int(round(x - lw)), int(round(mid - lh / 2))))
        x -= lw + 26 * s

    def right_text(text, font, fill, right):
        w = tw(d, text, font)
        d.text((right - w, mid), text, font=font, fill=fill, anchor='lm')

    right_text(PHONE, f_phone, WHITE, x)
    x -= tw(d, PHONE, f_phone) + 28 * s
    right_text(a.code, f_code, GOLD, x)

    bar.save(a.out)
    return 0


if __name__ == '__main__':
    sys.exit(main())
