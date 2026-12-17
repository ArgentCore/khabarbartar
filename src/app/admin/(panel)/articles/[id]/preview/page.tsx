import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import ArticleView from '@/components/site/ArticleView';

export const metadata = { title: 'پیش‌نمایش خبر' };

/** پیش‌نمایش دقیق صفحه عمومی خبر — فقط داخل پنل؛ انتشار پس از بازبینی همین صفحه */
export default async function ArticlePreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const article = await prisma.article.findUnique({
    where: { id },
    include: {
      category: true,
      mainImage: true,
      video: true,
      audio: true,
      tags: { include: { tag: true } },
      medias: { include: { media: true }, orderBy: { sortOrder: 'asc' } },
    },
  });
  if (!article) notFound();

  const siteUrl = process.env.SITE_URL ?? 'http://localhost:3000';

  return (
    <div>
      <div className="max-w-3xl mx-auto px-4 pt-5">
        <div className="no-print rounded-xl border border-amber-300 bg-amber-50 text-amber-800 text-sm p-3 flex items-center gap-3">
          <span className="font-bold">حالت پیش‌نمایش</span>
          <span className="text-xs">این همان چیزی است که پس از انتشار در سایت دیده می‌شود.</span>
        </div>
      </div>
      <ArticleView article={article} shareUrl={`${siteUrl}/news/${article.slug}`} />
    </div>
  );
}
