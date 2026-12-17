import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getPublishedArticleBySlug, getRelatedArticles } from '@/lib/queries';
import { getSettings } from '@/lib/settings';
import ArticleView from '@/components/site/ArticleView';
import NewsCard from '@/components/site/NewsCard';
import ViewCounter from '@/components/site/ViewCounter';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(slug);
  if (!article) return { title: 'خبر یافت نشد' };
  const title = article.seoTitle || article.title;
  const description = article.seoDescription || article.summary;
  return {
    title,
    description,
    alternates: { canonical: `/news/${article.slug}` },
    openGraph: {
      title,
      description,
      type: 'article',
      publishedTime: article.publishedAt?.toISOString(),
      // برای شبکه‌های اجتماعی نسخهٔ اصلی (JPEG) استفاده می‌شود
      images: article.mainImage ? [{ url: `/media/${article.mainImage.storageKey}` }] : undefined,
    },
  };
}

export default async function NewsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(slug);
  if (!article) notFound();

  const settings = await getSettings();
  const siteUrl = process.env.SITE_URL ?? 'http://localhost:3000';
  const shareUrl = `${siteUrl}/news/${article.slug}`;
  const related = await getRelatedArticles(article.categoryId, article.id, 3);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: article.title,
    description: article.seoDescription || article.summary,
    datePublished: article.publishedAt?.toISOString(),
    dateModified: article.updatedAt.toISOString(),
    image: article.mainImage ? [`${siteUrl}/media/${article.mainImage.storageKey}`] : undefined,
    articleSection: article.category.name,
    publisher: { '@type': 'NewsMediaOrganization', name: settings.site_name || 'خبر برتر' },
    mainEntityOfPage: shareUrl,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ArticleView article={article} shareUrl={shareUrl} />
      <ViewCounter articleId={article.id} />
      {related.length > 0 && (
        <section aria-labelledby="related" className="mx-auto max-w-7xl px-4 pb-10">
          <div className="flex items-center gap-3 mb-5">
            <span className="w-1.5 h-7 bg-navy rounded-full" aria-hidden="true" />
            <h2 id="related" className="text-xl font-extrabold text-navy-dark">اخبار مرتبط</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((a) => (
              <NewsCard key={a.id} a={a} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
