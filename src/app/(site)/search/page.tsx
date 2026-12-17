import { searchArticles } from '@/lib/queries';
import NewsCard from '@/components/site/NewsCard';
import Pagination from '@/components/site/Pagination';
import { toPersianDigits } from '@/lib/format';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 12;

export const metadata = {
  title: 'جست‌وجو',
  // صفحه‌های نتیجه جست‌وجو نباید در موتورهای جست‌وجو ایندکس شوند
  robots: { index: false, follow: true },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { q: qParam, page: pageParam } = await searchParams;
  const q = (qParam ?? '').trim();
  const parsedPage = Math.floor(Number(pageParam));
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const { items, total } = q ? await searchArticles(q, page, PAGE_SIZE) : { items: [], total: 0 };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <header className="mb-6">
        <h1 className="text-2xl font-extrabold text-navy-dark">جست‌وجوی خبر</h1>
        <form action="/search" method="get" className="mt-4 flex gap-2 max-w-xl">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="عبارت مورد نظر…"
            aria-label="عبارت جست‌وجو"
            className="flex-1 h-11 rounded-xl border border-gray-300 bg-offwhite px-4 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
          />
          <button type="submit" className="h-11 px-6 rounded-xl bg-navy text-white font-bold text-sm hover:bg-navy-light transition-colors">
            جست‌وجو
          </button>
        </form>
        {q && (
          <p className="mt-3 text-sm text-gray-500">
            {toPersianDigits(total)} نتیجه برای «{q}»
          </p>
        )}
      </header>

      {q && items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-300 p-10 text-center text-gray-500">
          نتیجه‌ای یافت نشد. عبارت کوتاه‌تری را امتحان کنید.
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((a) => (
          <NewsCard key={a.id} a={a} showViews />
        ))}
      </div>

      <Pagination page={page} total={total} pageSize={PAGE_SIZE} basePath={`/search?q=${encodeURIComponent(q)}`} />
    </div>
  );
}
