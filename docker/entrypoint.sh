#!/bin/sh
set -e

# اعمال مهاجرت‌های پایگاه داده پیش از بالا آمدن سرور (ایمن و بدون حذف داده)
if [ -n "$DATABASE_URL" ]; then
  echo "→ prisma migrate deploy"
  npx --no-install prisma migrate deploy
else
  echo "! DATABASE_URL تنظیم نشده است" >&2
  exit 1
fi

# ساخت پوشه رسانه در صورت نبود
mkdir -p "${MEDIA_STORAGE_DIR:-/data/media}"

exec "$@"
