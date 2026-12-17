import Link from 'next/link';
import Image from 'next/image';
import { sanitizeArticleHtml } from '@/lib/sanitize';
import { jalaliDateTime, toPersianDigits } from '@/lib/format';
import PrintButton from './PrintButton';

const NEWS_TYPE_LABELS: Record<string, string> = {
  ORIGINAL: 'خبر دست اول',
  REPOST: 'بازنشر',
  ANALYSIS: 'تحلیل',
  REPORT: 'گزارش',
};

type MediaLite = {
  storageKey: string;
  title: string;
  variants: unknown;
};

export type FullArticle = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content: string;
  newsType: string;
  sourceName: string | null;
  sourceUrl: string | null;
  publishedAt: Date | null;
  updatedAt: Date;
  views: number;
  seoTitle: string | null;
  category: { slug: string; name: string };
  mainImage: (MediaLite & { altText: string; width: number | null; height: number | null }) | null;
  video: MediaLite | null;
  audio: MediaLite | null;
  tags: Array<{ tag: { slug: string; name: string } }>;
};

/** کلید نسخه بهینه WebP اگر موجود باشد، وگرنه فایل اصلی */
function bestKey(m: MediaLite): string {
  const v = (m.variants ?? null) as Record<string, string> | null;
  return v?.large ?? m.storageKey;
}

/** نمای کامل مقاله — هم در صفحه عمومی و هم در پیش‌نمایش پنل مدیریت استفاده می‌شود */
export default function ArticleView({ article, shareUrl }: { article: FullArticle; shareUrl: string }) {
  const safeContent = sanitizeArticleHtml(article.content);
  const isUpdated =
    !!article.publishedAt && article.updatedAt.getTime() - article.publishedAt.getTime() > 60 * 1000;

  const shareLinks = [
    { label: 'تلگرام', href: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(article.title)}` },
    { label: 'واتس‌اپ', href: `https://api.whatsapp.com/send?text=${encodeURIComponent(article.title + ' ' + shareUrl)}` },
    { label: 'ایکس', href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(shareUrl)}` },
  ];

  return (
    <article className="mx-auto max-w-3xl px-4 py-6">
      <nav className="text-xs text-gray-500 mb-3 flex items-center gap-1.5" aria-label="مسیر">
        <Link href="/" className="hover:text-navy">خانه</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/category/${article.category.slug}`} className="hover:text-navy">
          {article.category.name}
        </Link>
      </nav>

      <h1 className="text-xl sm:text-3xl font-extrabold leading-9 sm:leading-12 text-navy-dark">{article.title}</h1>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-gray-500">
        {article.publishedAt && (
          <time dateTime={article.publishedAt.toISOString()}>{jalaliDateTime(article.publishedAt)}</time>
        )}
        <span className="bg-offwhite border border-gray-200 rounded-md px-2 py-0.5 font-medium text-navy">
          {NEWS_TYPE_LABELS[article.newsType]}
        </span>
        <span>{toPersianDigits(article.views)} بازدید</span>
        <span className="no-print ms-auto flex items-center gap-1.5">
          {shareLinks.map((s) => (
            <a
              key={s.label}
              href={s.href}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="border border-gray-300 rounded-lg px-2.5 py-1 hover:border-navy hover:text-navy transition-colors"
            >
              {s.label}
            </a>
          ))}
          <PrintButton />
        </span>
      </div>

      {isUpdated && (
        <p className="mt-2 text-xs text-gray-500">آخرین به‌روزرسانی: {jalaliDateTime(article.updatedAt)}</p>
      )}

      {article.sourceName && (
        <p className="mt-3 text-sm text-gray-600 bg-offwhite border-e-2 border-brand-green ps-3 pe-4 py-2 rounded-lg">
          منبع:{' '}
          {article.sourceUrl ? (
            <a
              href={article.sourceUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="text-navy-light underline underline-offset-4"
            >
              {article.sourceName}
            </a>
          ) : (
            <span className="font-medium">{article.sourceName}</span>
          )}
        </p>
      )}

      {article.mainImage && (
        <figure className="mt-5">
          <div
            className="relative rounded-2xl overflow-hidden bg-gray-100"
            style={{ aspectRatio: `${article.mainImage.width ?? 16} / ${article.mainImage.height ?? 9}` }}
          >
            <Image
              src={`/media/${bestKey(article.mainImage)}`}
              alt={article.mainImage.altText || article.title}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-cover"
            />
          </div>
          {article.mainImage.title && (
            <figcaption className="mt-2 text-xs text-gray-500 text-center">{article.mainImage.title}</figcaption>
          )}
        </figure>
      )}

      <p className="mt-5 text-base sm:text-lg font-bold leading-8 text-gray-800">{article.summary}</p>

      {article.video && (
        <video controls preload="metadata" className="mt-5 w-full rounded-2xl bg-black">
          <source src={`/media/${article.video.storageKey}`} />
          مرورگر شما از پخش ویدیو پشتیبانی نمی‌کند.
        </video>
      )}

      {article.audio && (
        <audio controls preload="metadata" src={`/media/${article.audio.storageKey}`} className="mt-5 w-full">
          مرورگر شما از پخش صدا پشتیبانی نمی‌کند.
        </audio>
      )}

      <div className="article-content mt-6 text-gray-800" dangerouslySetInnerHTML={{ __html: safeContent }} />

      {article.tags.length > 0 && (
        <div className="mt-8 flex flex-wrap gap-2">
          {article.tags.map(({ tag }) => (
            <span
              key={tag.slug}
              className="text-xs bg-offwhite border border-gray-200 text-gray-600 rounded-full px-3 py-1.5"
            >
              #{tag.name}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}
