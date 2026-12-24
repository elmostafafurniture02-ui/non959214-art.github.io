#!/usr/bin/env python3
"""علامة مائية محروقة في فيديوهات المتجر: لوجو المتجر + رقم الواتس + كود الموديل.

ليه محروقة في الملف ومش overlay وقت التشغيل:
الاستضافة ثابتة (Cloudflare Pages) ومفيش سيرفر يعالج الفيديو وقت التحميل.
أي حل بيحاول يحرق العلامة في المتصفح وقت التنزيل بيحتاج إعادة ترميز على الموبايل،
وده بطيء وبيفشل على آيفون كتير. فبنحرق العلامة مرة واحدة في الملف نفسه،
والملف اللي بيتعرض هو نفسه اللي بيتحمّل: مضمون ١٠٠٪ ومفيش ملفات مضاعفة.

الاستخدام:
    python3 scripts/wm-clip.py docs/photos/clips/mos-1902.mp4 [ملفات تانية...]

بيعدّل الملف في مكانه (الأصل محفوظ في تاريخ git). علامة الشغل بتتكتب في /tmp
(مش جوّه الريبو) عشان ما تتكررش المعالجة لنفس الملف في نفس التشغيل.
"""
import os, re, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOGO = os.path.join(ROOT, 'docs', 'photos', 'logo.webp')
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
PHONE = '01099146879'
W, PH = 720, 104


def plate(code: str, out: str) -> None:
    plate = Image.new('RGBA', (W, PH), (0, 0, 0, 0))
    scrim = Image.new('RGBA', (W, PH), (0, 0, 0, 0))
    ImageDraw.Draw(scrim).rounded_rectangle([0, 0, W, PH], radius=0, fill=(0, 0, 0, 110))
    plate = Image.alpha_composite(plate, scrim)
    d = ImageDraw.Draw(plate)
    fb = ImageFont.truetype(FONT, 34)
    fs = ImageFont.truetype(FONT, 30)
    logo = Image.open(LOGO).convert('RGBA')
    lh = 66
    lw = round(logo.width * lh / logo.height)
    logo = logo.resize((lw, lh), Image.LANCZOS)
    x = W - 22 - lw
    plate.alpha_composite(logo, (x, (PH - lh) // 2))
    x -= 26
    x -= d.textlength(PHONE, font=fb)
    d.text((x, (PH - 34) // 2 - 6), PHONE, font=fb, fill=(255, 255, 255, 255))
    x -= 28
    x -= d.textlength(code, font=fs)
    d.text((x, (PH - 30) // 2 - 5), code, font=fs, fill=(212, 184, 127, 255))
    plate.save(out)


def watermark(path: str, code: str = '') -> str:
    base = os.path.basename(path)
    if not code:
        m = re.match(r'mos-(\d+)\.mp4$', base)
        if not m:
            return f'skip (اسم مش متوقع): {base}'
        code = f'MOS{m.group(1)}'
    stamp = '/tmp/.wm-done-' + base
    if os.path.exists(stamp):
        return f'skip (متعمول قبل كده): {base}'
    with tempfile.TemporaryDirectory() as td:
        pl = os.path.join(td, 'plate.png')
        plate(code, pl)
        out = os.path.join(td, 'out.mp4')
        cmd = ['ffmpeg', '-v', 'error', '-y', '-i', path, '-i', pl,
               '-filter_complex', '[0:v][1:v]overlay=0:H-h',
               '-an', '-c:v', 'libx264', '-crf', '26', '-preset', 'medium',
               '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]
        r = subprocess.run(cmd, capture_output=True, text=True)
        if r.returncode != 0:
            return f'FAIL {base}: {r.stderr[:200]}'
        os.replace(out, path)
    open(stamp, 'w').write('1')
    return f'ok {base}'


if __name__ == '__main__':
    for arg in sys.argv[1:]:
        # الصيغة: مسار الكليب، أو مسار=الكود لو اسم الملف مش mos-XXXX
        if '=' in arg:
            p, code = arg.rsplit('=', 1)
        else:
            p, code = arg, ''
        print(watermark(p, code), flush=True)
