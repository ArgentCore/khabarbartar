import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { getArticlesByCategory } from '@/lib/queries';
import NewsCard from '@/components/site/NewsCard';
import Pagination from '@/components/site/Pagination';
import { toPersianDigits } from '@/lib/format';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 12;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = await prisma.category.findUnique({ where: { slug } });
  if (!category) return { title: 'دسته یافت نشد' };
  return {
    title: category.name,
    description: `آخرین اخبار دسته «${category.name}» در خبر برتر`,
    alternates: { canonical: `/category/${category.slug}` },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const [{ slug }, { page: pageParam }] = await Promise.all([params, searchParams]);
  const category = await prisma.category.findUnique({ where: { slug } });
  if (!category || !category.isActive) notFound();

  const parsedPage = Math.floor(Number(pageParam));
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const { items, total } = await getArticlesByCategory(category.id, page, PAGE_SIZE);
  // صفحه‌ای که وجود ندارد (مثلاً page=99) نباید پیام «هنوز خبری نیست» نشان دهد
  if (total > 0 && items.length === 0) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <header className="flex items-center gap-3 mb-6">
        <span className="w-1.5 h-8 bg-brand-red rounded-full" aria-hidden="true" />
        <h1 className="text-2xl font-extrabold text-navy-dark">{category.name}</h1>
        <span className="text-sm text-gray-500 ms-1">{`${toPersianDigits(total)} خبر`}</span>
      </header>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 p-10 text-center text-gray-500">
          هنوز خبری در این دسته منتشر نشده است.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((a) => (
            <NewsCard key={a.id} a={a} showViews />
          ))}
        </div>
      )}

      <Pagination page={page} total={total} pageSize={PAGE_SIZE} basePath={`/category/${slug}`} />
    </div>
  );
}
