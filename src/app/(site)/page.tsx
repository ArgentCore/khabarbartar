import Link from 'next/link';
import type { Metadata } from 'next';
import { getLatestArticles, getFeaturedArticles, getTickerArticles, publishedWhere } from '@/lib/queries';
import { prisma } from '@/lib/db';
import Ticker from '@/components/site/Ticker';
import NewsCard from '@/components/site/NewsCard';
import { jalaliDate, toPersianDigits } from '@/lib/format';

const cardSelect = {
  id: true, slug: true, title: true, summary: true, publishedAt: true, views: true,
  newsType: true,
  category: { select: { slug: true, name: true } },
  mainImage: { select: { storageKey: true, variants: true, altText: true, width: true, height: true } },
} as const;

function SectionTitle({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      <span className="w-1.5 h-7 bg-brand-red rounded-full" aria-hidden="true" />
      <h2 id={id} className="text-xl font-extrabold text-navy-dark">{children}</h2>
      <span className="h-px flex-1 bg-gradient-to-l from-gray-200 to-transparent" aria-hidden="true" />
    </div>
  );
}

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { alternates: { canonical: '/' } };

export default async function HomePage() {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [ticker, featuredRaw, latestRaw, importantRaw, reportsRaw, videosRaw, galleryRaw, topCategories] = await Promise.all([
    getTickerArticles(),
    getFeaturedArticles(3),
    getLatestArticles(12),
    // اخبار مهم: پربازدیدترین خبرهای ۳۰ روز گذشته
    prisma.article.findMany({
      where: { ...publishedWhere(), publishedAt: { gte: thirtyDaysAgo, lte: now } },
      orderBy: [{ views: 'desc' }, { publishedAt: 'desc' }],
      take: 7,
      select: cardSelect,
    }),
    // گزارش و تحلیل
    prisma.article.findMany({
      where: { ...publishedWhere(), newsType: { in: ['ANALYSIS', 'REPORT'] } },
      orderBy: { publishedAt: 'desc' },
      take: 5,
      select: cardSelect,
    }),
    // ویدیو
    prisma.article.findMany({
      where: { ...publishedWhere(), videoId: { not: null } },
      orderBy: { publishedAt: 'desc' },
      take: 3,
      select: { ...cardSelect, video: { select: { storageKey: true, variants: true, title: true } } },
    }),
    // گالری تصاویر: تازه‌ترین خبرهای دارای تصویر شاخص
    prisma.article.findMany({
      where: { ...publishedWhere(), mainImageId: { not: null } },
      orderBy: { publishedAt: 'desc' },
      take: 12,
      select: { id: true, slug: true, title: true, mainImage: { select: { storageKey: true, variants: true, altText: true } } },
    }),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { order: 'asc' },
      take: 4,
      select: { id: true, slug: true, name: true },
    }),
  ]);

  // جلوگیری از تکرار خبر در بخش‌های صفحه: هر خبر یک بار در جای اصلی خود نمایش داده می‌شود.
  // اگر خبر جدیدی برای پر کردن بخش نبود، از خبرهای تکراری پر می‌شود تا بخش خالی نماند.
  const used = new Set<string>();
  function takeFresh<T extends { id: string }>(list: T[], n: number): T[] {
    const picked = list.filter((x) => !used.has(x.id)).slice(0, n);
    if (picked.length < n) {
      for (const x of list) {
        if (picked.length >= n) break;
        if (!picked.includes(x)) picked.push(x);
      }
    }
    for (const x of picked) used.add(x.id);
    return picked;
  }

  const featured = takeFresh(featuredRaw, 3);
  const latest = takeFresh(latestRaw, 6);
  const important = takeFresh(importantRaw, 5);
  const reports = takeFresh(reportsRaw, 3);
  const videos = takeFresh(videosRaw, 3);
  const gallery = takeFresh(galleryRaw, 6);

  const categoryBlocks = (
    await Promise.all(
      topCategories.map(async (c) => ({
        category: c,
        articles: await prisma.article.findMany({
          where: { ...publishedWhere(), categoryId: c.id },
          orderBy: { publishedAt: 'desc' },
          take: 5,
          select: cardSelect,
        }),
      })),
    )
  )
    .map((b) => ({ category: b.category, articles: takeFresh(b.articles, 4) }))
    .filter((b) => b.articles.length > 0);

  const [hero, ...restFeatured] = featured;
  const heroSpan = restFeatured.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12';
  const isEmpty = featured.length === 0 && latest.length === 0;

  return (
    <div className="mx-auto max-w-7xl px-4">
      <Ticker items={ticker} />

      {isEmpty ? (
        <div className="my-16 rounded-3xl border border-dashed border-gray-300 bg-offwhite p-12 text-center">
          <p className="text-lg font-bold text-navy-dark">هنوز خبری منتشر نشده است.</p>
          <p className="mt-2 text-sm text-gray-500">اولین اخبار به‌زودی در همین صفحه منتشر می‌شود.</p>
        </div>
      ) : (
        <>
          {/* اخبار ویژه */}
          <section aria-labelledby="featured" className="mt-6">
            <h2 id="featured" className="sr-only">اخبار ویژه</h2>
            {hero ? (
              <div className="grid gap-4 lg:grid-cols-12 lg:h-[480px] xl:h-[520px]">
                <div className={`${heroSpan} h-[300px] sm:h-[400px] lg:h-full`}>
                  <NewsCard a={hero} variant="hero" priority />
                </div>
                {restFeatured.length > 0 && (
                  <div className="lg:col-span-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-2 lg:h-full">
                    {restFeatured.slice(0, 2).map((a) => (
                      <NewsCard key={a.id} a={a} variant="overlay" />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500">
                هنوز خبر ویژه‌ای منتشر نشده است.
              </div>
            )}
          </section>

          {/* آخرین اخبار + پربازدیدها */}
          <div className="mt-12 grid gap-8 lg:grid-cols-12">
            {latest.length > 0 && (
              <section aria-labelledby="latest" className={important.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12'}>
                <SectionTitle id="latest">آخرین اخبار</SectionTitle>
                <div className="grid gap-4 sm:grid-cols-2">
                  {latest.map((a) => (
                    <NewsCard key={a.id} a={a} showViews />
                  ))}
                </div>
              </section>
            )}

            {important.length > 0 && (
              <aside aria-labelledby="important" className={latest.length > 0 ? 'lg:col-span-4' : 'lg:col-span-12'}>
                <SectionTitle id="important">پربازدیدهای ماه</SectionTitle>
                <ol className="bg-offwhite border border-gray-200/80 rounded-2xl divide-y divide-gray-200/70 overflow-hidden">
                  {important.map((a, i) => (
                    <li key={a.id} className="group flex items-start gap-3 p-4 hover:bg-white transition-colors">
                      <span
                        className={`text-2xl font-extrabold leading-none w-7 shrink-0 ${
                          i === 0 ? 'text-brand-red' : 'text-navy/25'
                        }`}
                        aria-hidden="true"
                      >
                        {toPersianDigits(i + 1)}
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm leading-6 line-clamp-2">
                          <Link href={`/news/${a.slug}`} className="hover:text-navy-light transition-colors">
                            {a.title}
                          </Link>
                        </h3>
                        <div className="mt-1.5 flex items-center gap-2 text-[11px] text-gray-500">
                          <span className="text-brand-red-dark font-bold">{a.category.name}</span>
                          <span aria-hidden="true" className="w-1 h-1 rounded-full bg-gray-300" />
                          <span>{toPersianDigits(a.views)} بازدید</span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              </aside>
            )}
          </div>

          {/* دسته‌های اصلی */}
          {categoryBlocks.length > 0 && (
            <section aria-label="دسته‌های خبری" className="mt-14 grid gap-x-8 gap-y-10 md:grid-cols-2">
              {categoryBlocks.map((b) => {
                const [lead, ...rest] = b.articles;
                return (
                  <div key={b.category.id}>
                    <div className="flex items-center gap-3 mb-4">
                      <span className="w-1.5 h-6 bg-navy rounded-full" aria-hidden="true" />
                      <h3 className="text-lg font-extrabold text-navy-dark">{b.category.name}</h3>
                      <span className="h-px flex-1 bg-gray-200" aria-hidden="true" />
                      <Link
                        href={`/category/${b.category.slug}`}
                        className="text-xs font-medium text-navy-light hover:text-brand-red-dark transition-colors"
                      >
                        همه اخبار ←
                      </Link>
                    </div>
                    {lead && <NewsCard a={lead} />}
                    {rest.length > 0 && (
                      <div className="mt-2">
                        {rest.map((a) => (
                          <NewsCard key={a.id} a={a} variant="row" showViews />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          )}

          {/* گزارش و تحلیل */}
          {reports.length > 0 && (
            <section aria-labelledby="reports" className="mt-14">
              <SectionTitle id="reports">گزارش و تحلیل</SectionTitle>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {reports.map((a) => (
                  <NewsCard key={a.id} a={a} />
                ))}
              </div>
            </section>
          )}

          {/* ویدیو */}
          {videos.length > 0 && (
            <section aria-labelledby="videos" className="mt-14">
              <SectionTitle id="videos">ویدیو</SectionTitle>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {videos.map((a) => {
                  const posterVariant = (a.mainImage?.variants as { card?: string } | null) ?? {};
                  const poster = a.mainImage
                    ? `/media/${posterVariant.card ?? a.mainImage.storageKey}`
                    : undefined;
                  return (
                    <article key={a.id} className="group relative rounded-2xl overflow-hidden bg-navy-dark text-white shadow-sm">
                      <Link href={`/news/${a.slug}`} className="block relative aspect-video bg-black" aria-label={a.title}>
                        <video
                          preload="metadata"
                          muted
                          playsInline
                          poster={poster}
                          className="absolute inset-0 h-full w-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
                          src={`/media/${a.video?.storageKey}`}
                        />
                        <span className="absolute inset-0 bg-gradient-to-t from-navy-dark/90 via-transparent to-transparent" aria-hidden="true" />
                        <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
                          <span className="h-14 w-14 rounded-full bg-white/95 text-navy flex items-center justify-center text-xl shadow-lg group-hover:scale-110 transition-transform">
                            ▶
                          </span>
                        </span>
                        <span className="absolute bottom-0 start-0 end-0 p-4">
                          <span className="block font-bold text-sm leading-6 line-clamp-2">{a.title}</span>
                          <time className="text-[11px] text-white/65 mt-1 block">{jalaliDate(a.publishedAt)}</time>
                        </span>
                      </Link>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* گالری تصاویر */}
          {gallery.length > 0 && (
            <section aria-labelledby="gallery" className="mt-14">
              <SectionTitle id="gallery">گالری تصاویر</SectionTitle>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {gallery.map((a) => {
                  const v = (a.mainImage?.variants as { card?: string } | null) ?? {};
                  return (
                    <a
                      key={a.id}
                      href={`/news/${a.slug}`}
                      className="group relative aspect-square rounded-2xl overflow-hidden bg-gray-100 shadow-sm"
                      title={a.title}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/media/${v.card ?? a.mainImage?.storageKey}`}
                        alt={a.mainImage?.altText || a.title}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-dark/95 via-navy-dark/50 to-transparent p-3 pt-8 text-xs font-medium text-white leading-5 line-clamp-2">
                        {a.title}
                      </span>
                    </a>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
