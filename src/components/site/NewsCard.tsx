import Image from 'next/image';
import Link from 'next/link';
import type { ArticleCardData } from '@/lib/queries';
import { jalaliDate, toPersianDigits } from '@/lib/format';

const NEWS_TYPE_LABELS: Record<string, string> = {
  ORIGINAL: 'خبر',
  REPOST: 'بازنشر',
  ANALYSIS: 'تحلیل',
  REPORT: 'گزارش',
};

type VariantMap = { thumb?: string; card?: string; large?: string } | null;

function variantKey(a: ArticleCardData, name: keyof NonNullable<VariantMap>): string {
  const v = (a.mainImage?.variants as VariantMap) ?? null;
  return v?.[name] ?? a.mainImage?.storageKey ?? '';
}

function CategoryPill({ slug, name }: { slug: string; name: string }) {
  return (
    <Link
      href={`/category/${slug}`}
      className="inline-block bg-navy/90 text-white text-[11px] font-bold px-2.5 py-1 rounded-md hover:bg-navy transition-colors backdrop-blur-sm"
    >
      {name}
    </Link>
  );
}

function Thumb({ a, sizes }: { a: ArticleCardData; sizes: string }) {
  if (a.mainImage) {
    return (
      <Image
        src={`/media/${variantKey(a, 'card')}`}
        alt={a.mainImage.altText || a.title}
        fill
        sizes={sizes}
        className="object-cover group-hover:scale-105 transition-transform duration-500"
      />
    );
  }
  // جای‌نگهدار خبر بدون تصویر
  return (
    <div className="absolute inset-0 bg-gradient-to-br from-navy to-navy-light flex items-center justify-center">
      <img src="/logo.jpg" alt="" width={40} height={40} className="h-10 w-10 rounded-lg opacity-80" />
    </div>
  );
}

/** کارت خبر — چهار نوع نمایش: hero (ویژه بزرگ)، overlay (ویژه کوچک روی تصویر)، card (شبکه‌ای)، row (فهرستی) */
export default function NewsCard({
  a,
  variant = 'card',
  showViews = false,
  priority = false,
}: {
  a: ArticleCardData;
  variant?: 'hero' | 'overlay' | 'card' | 'row';
  showViews?: boolean;
  priority?: boolean;
}) {
  if (variant === 'row') {
    return (
      <article className="group flex gap-3 py-3 border-b border-gray-100 last:border-0">
        <Link
          href={`/news/${a.slug}`}
          className="relative w-24 h-20 rounded-xl overflow-hidden shrink-0 bg-gray-100"
          aria-hidden="true"
          tabIndex={-1}
        >
          <Thumb a={a} sizes="96px" />
        </Link>
        <div className="min-w-0">
          <div className="text-[11px] text-brand-red-dark font-bold mb-1">{a.category.name}</div>
          <h3 className="font-bold text-sm leading-6 line-clamp-2">
            <Link href={`/news/${a.slug}`} className="hover:text-navy-light transition-colors">
              {a.title}
            </Link>
          </h3>
          <div className="flex items-center gap-2 text-[11px] text-gray-500 mt-1">
            <time>{jalaliDate(a.publishedAt)}</time>
            {showViews && (
              <>
                <span aria-hidden="true" className="w-1 h-1 rounded-full bg-gray-300" />
                <span>{toPersianDigits(a.views)} بازدید</span>
              </>
            )}
          </div>
        </div>
      </article>
    );
  }

  if (variant === 'hero') {
    return (
      <article className="group relative h-full min-h-[320px] rounded-3xl overflow-hidden shadow-lg shadow-navy-dark/10 bg-navy-dark">
        <Link href={`/news/${a.slug}`} className="absolute inset-0 block" aria-label={a.title}>
          {a.mainImage ? (
            <Image
              src={`/media/${variantKey(a, 'large')}`}
              alt={a.mainImage.altText || a.title}
              fill
              priority={priority}
              sizes="(max-width: 1024px) 100vw, 66vw"
              className="object-cover opacity-95 group-hover:scale-[1.03] transition-transform duration-700"
            />
          ) : (
            <span className="absolute inset-0 bg-gradient-to-br from-navy to-navy-light" aria-hidden="true" />
          )}
          <span
            className="absolute inset-0 bg-gradient-to-t from-navy-dark via-navy-dark/55 to-transparent"
            aria-hidden="true"
          />
          <span className="absolute bottom-0 start-0 end-0 p-5 sm:p-7 block text-white">
            <span className="flex items-center gap-2 mb-3">
              <span className="bg-brand-red text-white text-xs font-bold px-3 py-1 rounded-lg">
                {a.category.name}
              </span>
              <span className="text-white/75 text-xs">{NEWS_TYPE_LABELS[a.newsType]}</span>
            </span>
            <span className="block text-xl sm:text-3xl font-extrabold leading-9 sm:leading-[3rem] drop-shadow-sm">
              {a.title}
            </span>
            <span className="hidden sm:block mt-3 text-sm sm:text-base text-white/85 leading-7 line-clamp-2 max-w-2xl">
              {a.summary}
            </span>
            <span className="mt-4 flex items-center gap-3 text-xs text-white/70">
              <time>{jalaliDate(a.publishedAt)}</time>
              <span aria-hidden="true" className="w-1 h-1 rounded-full bg-white/50" />
              <span>{toPersianDigits(a.views)} بازدید</span>
            </span>
          </span>
        </Link>
      </article>
    );
  }

  if (variant === 'overlay') {
    return (
      <article className="group relative h-full min-h-[150px] rounded-2xl overflow-hidden shadow-sm bg-navy-dark">
        <Link href={`/news/${a.slug}`} className="absolute inset-0 block" aria-label={a.title}>
          {a.mainImage ? (
            <Image
              src={`/media/${variantKey(a, 'card')}`}
              alt={a.mainImage.altText || a.title}
              fill
              sizes="(max-width: 1024px) 100vw, 33vw"
              className="object-cover opacity-90 group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <span className="absolute inset-0 bg-gradient-to-br from-navy to-navy-light" aria-hidden="true" />
          )}
          <span className="absolute inset-0 bg-gradient-to-t from-navy-dark via-navy-dark/45 to-transparent" aria-hidden="true" />
          <span className="absolute bottom-0 start-0 end-0 p-4 block text-white">
            <span className="flex items-center gap-2 mb-1.5">
              <span className="bg-white/95 text-navy text-[11px] font-bold px-2 py-0.5 rounded-md">
                {a.category.name}
              </span>
              <span className="text-white/70 text-[11px]">{NEWS_TYPE_LABELS[a.newsType]}</span>
            </span>
            <span className="block font-extrabold text-sm sm:text-base leading-7 line-clamp-2 drop-shadow-sm">
              {a.title}
            </span>
            <span className="mt-1.5 block text-[11px] text-white/65">
              <time>{jalaliDate(a.publishedAt)}</time>
            </span>
          </span>
        </Link>
      </article>
    );
  }

  return (
    <article className="group bg-white rounded-2xl overflow-hidden border border-gray-200/80 shadow-sm hover:shadow-lg hover:border-gray-300 transition-all duration-300 flex flex-col">
      <div className="relative aspect-video overflow-hidden bg-gray-100">
        {/* تصویر و برچسب دسته نباید داخل یک لینک باشند (لینک تودرتو HTML نامعتبر است و hydration را می‌شکند) */}
        <Link href={`/news/${a.slug}`} className="absolute inset-0 block" aria-hidden="true" tabIndex={-1}>
          <Thumb a={a} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
        </Link>
        <span className="absolute top-3 start-3">
          <CategoryPill slug={a.category.slug} name={a.category.name} />
        </span>
      </div>
      <div className="p-4 flex flex-col gap-2 flex-1">
        <h3 className="font-bold text-base leading-7 line-clamp-2">
          <Link href={`/news/${a.slug}`} className="hover:text-navy-light transition-colors">
            {a.title}
          </Link>
        </h3>
        <p className="text-sm text-gray-600 leading-6 line-clamp-2 flex-1">{a.summary}</p>
        <div className="flex items-center justify-between text-[11px] text-gray-500 pt-2.5 border-t border-gray-100 mt-auto">
          <time>{jalaliDate(a.publishedAt)}</time>
          {showViews && <span>{toPersianDigits(a.views)} بازدید</span>}
        </div>
      </div>
    </article>
  );
}
