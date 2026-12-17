import { notFound } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/db';
import ArticleForm from '@/components/admin/ArticleForm';

export const metadata = { title: 'ویرایش خبر' };

function toDatetimeLocal(d: Date | null): string {
  if (!d) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const article = await prisma.article.findUnique({
    where: { id },
    include: {
      category: true,
      mainImage: true,
      video: true,
      audio: true,
      tags: { include: { tag: true } },
    },
  });
  if (!article) notFound();

  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { order: 'asc' },
    select: { id: true, name: true },
  });

  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <h1 className="text-xl font-extrabold text-navy-dark">ویرایش خبر</h1>
        <Link href={`/admin/articles/${id}/preview`} className="ms-auto text-sm border border-gray-300 rounded-xl px-4 py-2.5 hover:border-navy hover:text-navy transition-colors">
          پیش‌نمایش ↗
        </Link>
      </div>
      <ArticleForm
        categories={categories}
        initial={{
          id: article.id,
          title: article.title,
          slug: article.slug,
          summary: article.summary,
          content: article.content,
          categoryId: article.categoryId,
          newsType: article.newsType,
          sourceName: article.sourceName,
          sourceUrl: article.sourceUrl,
          publishedAt: toDatetimeLocal(article.publishedAt),
          seoTitle: article.seoTitle,
          seoDescription: article.seoDescription,
          tags: article.tags.map((t) => t.tag.name).join('، '),
          showInTicker: article.showInTicker,
          status: article.status,
          mainImageId: article.mainImageId,
          videoId: article.videoId,
          audioId: article.audioId,
        }}
      />
    </div>
  );
}
