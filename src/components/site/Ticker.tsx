import Link from 'next/link';
import type { ArticleCardData } from '@/lib/queries';

/**
 * نوار خبر فوری — تازه‌ترین خبرهای منتشرشده طبق قاعده تنظیمات.
 * اگر خبر واجد شرایطی نباشد، کل نوار مخفی است.
 * فهرست دوبار رندر می‌شود تا حلقهٔ پیمایش بدون درز باشد (نسخهٔ دوم از صفحه‌خوان‌ها و کیبورد پنهان است).
 */
export default function Ticker({ items }: { items: ArticleCardData[] }) {
  if (items.length === 0) return null;

  const list = (keyPrefix: string, isClone: boolean) => (
    <ol key={keyPrefix} className="flex items-center shrink-0" aria-hidden={isClone || undefined}>
      {items.map((a) => (
        <li key={keyPrefix + a.id} className="flex items-center">
          <Link
            href={`/news/${a.slug}`}
            tabIndex={isClone ? -1 : undefined}
            className="px-5 text-sm font-medium hover:underline underline-offset-4 whitespace-nowrap"
          >
            {a.title}
          </Link>
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-white/50" />
        </li>
      ))}
    </ol>
  );

  return (
    <div className="kb-ticker no-print bg-brand-red text-white overflow-hidden">
      <div className="mx-auto max-w-7xl flex items-stretch">
        <span className="shrink-0 z-10 bg-brand-red-dark px-4 py-1.5 my-1 ms-2 rounded-full text-sm font-extrabold flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-white animate-pulse" aria-hidden="true" />
          فوری
        </span>
        {/* چیدمان LTR تا نوار از لبهٔ چپ شروع شود و حرکت ۰ تا ۵۰٪- بدون پرش و درز باشد */}
        <div className="overflow-hidden flex-1 flex items-center" dir="ltr">
          <div className="kb-ticker-track">
            {list('a', false)}
            {list('b', true)}
          </div>
        </div>
      </div>
    </div>
  );
}
