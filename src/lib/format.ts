/** قالب‌بندی تاریخ/زمان جلالی با Intl داخلی Node (بدون کتابخانه اضافه) */

const dateFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});

const dateTimeFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const shortFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function jalaliDate(d: Date | string | null | undefined): string {
  if (!d) return '';
  return dateFmt.format(typeof d === 'string' ? new Date(d) : d);
}

export function jalaliDateTime(d: Date | string | null | undefined): string {
  if (!d) return '';
  return dateTimeFmt.format(typeof d === 'string' ? new Date(d) : d);
}

export function jalaliShort(d: Date | string | null | undefined): string {
  if (!d) return '';
  return shortFmt.format(typeof d === 'string' ? new Date(d) : d);
}

/** تبدیل ارقام فارسی به لاتین (برای مقایسه/ذخیره) */
export function toLatinDigits(s: string): string {
  return s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}

/** تبدیل ارقام لاتین به فارسی (برای نمایش) */
export function toPersianDigits(s: string | number): string {
  return String(s).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}

/** نمایش بازدید به فارسی */
export function formatViews(n: number): string {
  return `${toPersianDigits(n)} بازدید`;
}
