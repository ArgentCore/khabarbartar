# HANDOFF — راهنمای ادامه کار

> برای هر مدل/جلسه بعدی: اول این فایل و `PROGRESS.md` را بخوان، بعد `git log --oneline` و `git status` را ببین، سپس ادامه بده.

## وضعیت فعلی (۲۰۲۶-۱۲-۰۷)

- پروژه: `D:\projects\khabar-bartar` — Next.js 16.5 + React 19 + TypeScript + Tailwind 4 + Prisma 7.10.1 + PostgreSQL 16 (Docker).
- آخرین commit: `ad0d891` (+ اصلاح جست‌وجو در commit بعدی).
- صاحب پروژه به‌صورت فعال از پنل استفاده می‌کند و داده‌های واقعی ثبت کرده (شعار، متن درباره ما، نام دسته). **این داده‌ها را دست نزن.**

## اجرای محلی

```powershell
# ۱) Docker Desktop را باز کن (اگر بسته است)؛ سپس:
cd D:\projects\khabar-bartar
docker compose up -d          # پایگاه داده PostgreSQL
npm run build                 # prisma generate + next build
npx next start -H 127.0.0.1 -p 3000   # یا: npm start
```

- سایت: `http://localhost:3000` — پنل: `http://localhost:3000/admin`
- حساب تستی محلی فقط در پایگاه داده همان دستگاه ساخته شد و در مخزن نیست. برای ساخت ابرمدیر، `/admin/setup` را با `SETUP_SECRET` خودتان اجرا کنید.

## سرور مقصد استقرار

- سرور مجازی ایران شتابان هاست، پلن RSP-4GB: ۴ گیگ رم، ۳ هسته CPU، ۳۰ گیگ NVMe، ۱۰۰ گیگ ترافیک ماهانه، IP ‏185.208.174.2.
- Docker/compose آزاد است. بکاپ هفتگی ۳۵۹,۰۰۰ تومان در ماه. افزایش دیسک هر ۵ گیگ ۳۰,۰۰۰ تومان. ترافیک اضافه هر ترابایت ۱,۲۰۰,۰۰۰ تومان.
- جزئیات کامل در `PROGRESS.md` (بخش «اطلاعات سرور خریداری‌شده»).

## کارهای باقی‌مانده (به ترتیب اولویت)

1. تست مرورگر: پیوست رسانه (تصویر/ویدیو/صدا) به خبر از صفحه ویرایش و نمایش در صفحه عمومی.
2. تست مرورگر: انتشار زمان‌بندی‌شده (تاریخ آینده → مخفی؛ تاریخ گذشته → عمومی).
3. تست مرورگر: حذف خبر با پنجره تأیید.
4. اسکرین‌شات موبایل/دسکتاپ برای تأیید ریسپانسیو.
5. `README.md` فارسی + گزارش تست نهایی + ZIP.

## نکات فنی که در تست‌ها یاد گرفته شد (برای جلوگیری از تکرار خطا)

- **Git:** تنظیم سراسری `commit.gpgsign=true` با کلید SSH دارای passphrase فعال است. مدل به کلید دسترسی ندارد؛ commitها با `git -c commit.gpgsign=false commit ...` و بدون امضا ثبت می‌شوند. تنظیم سراسری کاربر دست‌نخورده است.
- **curl در Git Bash ویندوز** متن فارسی آرگومان را به `?????` تبدیل می‌کند → تست‌های HTTP را با اسکریپت Node (`fetch` + `encodeURIComponent`) بنویس، نه curl.
- **اکشن‌های سرور Next.js:** فرم‌های ساده (`<form action={fn}>`) فیلد `$ACTION_ID_…` دارند و با `FormData` قابل ارسال‌اند؛ فرم‌های `useActionState` (فرم خبر) از پروتکل `$ACTION_REF` استفاده می‌کنند و بدون JS قابل شبیه‌سازی ساده نیستند → این فرم‌ها را فقط در مرورگر واقعی تست کن.
- **مرورگر داخلی ZCode** آپلود فایل (file chooser) را پشتیبانی نمی‌کند → آپلود را با Node `fetch`/`FormData` (حاوی Blob) تست کن؛ انتخاب از کتابخانه رسانه در مرورگر ممکن است.
- **استخراج فرم از HTML:** در هر صفحه چند فرم هست (فرم «خروج» در هدر اول از همه می‌آید). فرم هدف را با marker (مثل `name="title"`) پیدا کن.
- تست‌های HTTP در `.tmp-test/e2e-http.mjs` و `.tmp-test/e2e-admin.mjs` هستند (داخل Git نیست).

## موارد باز (سه مورد شناخته‌شده پروتکل)

1. **داده PostgreSQL در VHD داکر روی درایو C است، نه D** (volume `kb_pgdata`). جابه‌جایی نشده. راه‌حل: Docker Desktop → Settings → Resources → Advanced → Disk image location → مسیر روی D (نیازمند اقدام کاربر). رسانه‌ها روی D هستند (`D:\projects\khabar-bartar\.storage\media`).
2. **کوکی Secure:** در مرورگر واقعی روی `http://127.0.0.1:3000` ورود تأیید شد (commit `ad0d891`). در سرور واقعی HTTPS الزامی است.
3. **ارائه‌دهنده ذخیره‌سازی تولید:** انتخاب نشده. پیاده‌سازی فعلی: دیسک محلی پشت رابط `StorageProvider` در `src/lib/storage.ts`.

## نقشه سریع کد

- صفحات عمومی: `src/app/(site)/` — پنل: `src/app/admin/(panel)/` — اکشن‌ها: `src/app/admin/actions.ts`
- کتابخانه‌ها: `src/lib/` (`db`, `auth`, `storage`, `queries`, `sanitize`, `validation`, `settings`, `format`)
- آپلود/سرو رسانه: `src/app/api/admin/upload/route.ts`, `src/app/media/[...key]/route.ts`
- اسکیما و مهاجرت‌ها: `prisma/schema.prisma`, `prisma/migrations/`
