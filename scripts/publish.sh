#!/bin/sh
# نشر المتجر في خطوة واحدة: يولّد نسخ تحميل أي كليب جديد، يبني، يكوميت، يدفع.
# استخدام: sh scripts/publish.sh "رسالة الكوميت"
set -e
cd "$(git rev-parse --show-toplevel)"
node scripts/gen-clip-dl.mjs
npx vite build
git add -A docs src scripts package.json
git -c user.name="store-bot" -c user.email="store@local" commit -m "${1:-تحديث المتجر}"
git pull --rebase origin main || true
git push origin main
