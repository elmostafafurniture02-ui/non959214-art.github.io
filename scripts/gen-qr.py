#!/usr/bin/env python3
"""يولّد كود QR للمتجر محليًا (بدون أي خدمة خارجية) ويحفظه في docs/photos.

التشغيل:  python3 scripts/gen-qr.py
محتاج:    pip install segno
"""
import segno

URL = "https://elmostafa-furniture.pages.dev/"
DARK = "#101012"
LIGHT = "#ffffff"

qr = segno.make(URL, error="m")
qr.save("docs/photos/qr-store-home.svg", scale=10, border=4, dark=DARK, light=LIGHT)
qr.save("docs/photos/qr-store-home.png", scale=12, border=4, dark=DARK, light=LIGHT)
print(f"ok: {URL} | version={qr.version} | modules={len(qr.matrix)}")
