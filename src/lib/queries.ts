import 'server-only';
import { prisma } from './db';
import type { Prisma } from '@/generated/prisma/client';

/** نرمال‌سازی متن فارسی برای جست‌وجو: ی/ي، ک/ك، ا/أ/إ/آ و حذف اعراب و نیم‌فاصله */
export function normalizeFa(input: string): string {
  return input
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ۀ|ة/g, 'ه')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // اعراب و کشیده
    .replace(/\u200c/g, ' ') // نیم‌فاصله → فاصله
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const articleCardSelect = {
  id: true,
  slug: true,
  title: true,
  summary: true,
  publishedAt: true,
  views: true,
  newsType: true,
  category: { select: { slug: true, name: true } },
  mainImage: { select: { storageKey: true, variants: true, altText: true, width: true, height: true } },
} satisfies Prisma.ArticleSelect;

export type ArticleCardData = Prisma.ArticleGetPayload<{ select: typeof articleCardSelect }>;

/**
 * شرط عمومی: منتشرشده و زمان انتشار گذشته (پشتیبانی از زمان‌بندی انتشار).
 * زمان باید در هر فراخوانی تازه محاسبه شود؛ اگر یک‌بار در سطح ماژول ساخته شود،
 * خبرهای زمان‌بندی‌شده تا ری‌استارت سرور نمایش داده نمی‌شوند.
 */
export function publishedWhere(): Prisma.ArticleWhereInput {
  return { status: 'PUBLISHED', publishedAt: { lte: new Date(), not: null } };
}

/** آخرین خبرهای منتشرشده برای صفحه اصلی */
export async function getLatestArticles(limit = 12, offset = 0): Promise<ArticleCardData[]> {
  return prisma.article.findMany({
    where: publishedWhere(),
    orderBy: { publishedAt: 'desc' },
    take: limit,
    skip: offset,
    select: articleCardSelect,
  });
}

/** خبرهای ویژه (تازه‌ترین‌های دارای تصویر شاخص) */
export async function getFeaturedArticles(limit = 4): Promise<ArticleCardData[]> {
  return prisma.article.findMany({
    where: { ...publishedWhere(), mainImageId: { not: null } },
    orderBy: { publishedAt: 'desc' },
    take: limit,
    select: articleCardSelect,
  });
}

/** اخبار یک دسته (صفحه‌بندی‌شده) */
export async function getArticlesByCategory(
  categoryId: string,
  page = 1,
  pageSize = 12,
): Promise<{ items: ArticleCardData[]; total: number }> {
  const [items, total] = await Promise.all([
    prisma.article.findMany({
      where: { ...publishedWhere(), categoryId },
      orderBy: { publishedAt: 'desc' },
      take: pageSize,
      skip: (page - 1) * pageSize,
      select: articleCardSelect,
    }),
    prisma.article.count({ where: { ...publishedWhere(), categoryId } }),
  ]);
  return { items, total };
}

/** خبر فوری نوار بالای سایت بر اساس قاعده تنظیمات */
export async function getTickerArticles(): Promise<ArticleCardData[]> {
  const [windowHours, maxItems] = await Promise.all([
    getSettingNum('ticker_window_hours', 24),
    getSettingNum('ticker_max_items', 10),
  ]);
  const since = new Date(Date.now() - windowHours * 60 * 60 * 1000);
  return prisma.article.findMany({
    where: {
      ...publishedWhere(),
      showInTicker: true,
      publishedAt: { gte: since, lte: new Date(), not: null },
    },
    orderBy: { publishedAt: 'desc' },
    take: maxItems,
    select: articleCardSelect,
  });
}

/** خبر منتشرشده با نشانی — برای صفحه عمومی */
export async function getPublishedArticleBySlug(slug: string) {
  return prisma.article.findFirst({
    where: { slug, status: 'PUBLISHED', publishedAt: { lte: new Date(), not: null } },
    include: {
      category: true,
      mainImage: true,
      video: true,
      audio: true,
      tags: { include: { tag: true } },
      medias: { include: { media: true }, orderBy: { sortOrder: 'asc' } },
    },
  });
}

/** مرتبط‌ها: آخرین خبرهای همان دسته به‌جز خبر فعلی */
export async function getRelatedArticles(categoryId: string, excludeId: string, limit = 4): Promise<ArticleCardData[]> {
  return prisma.article.findMany({
    where: { ...publishedWhere(), categoryId, id: { not: excludeId } },
    orderBy: { publishedAt: 'desc' },
    take: limit,
    select: articleCardSelect,
  });
}

/**
 * جست‌وجوی خبر (عنوان + خلاصه + متن) — نرمال‌سازی متقارن با تابع kb_normalize پایگاه داده.
 * هر دو طرف مقایسه (متن ذخیره‌شده و عبارت جست‌وجو) با همان تابع نرمال می‌شوند تا
 * تفاوت‌های نویسه‌ای فارسی (ی/ي، ک/ك، ا/أ/إ/آ، نیم‌فاصله و اعراب) نتیجه را خراب نکنند.
 * ایندکس‌های GIN trgm روی kb_normalize(title) و kb_normalize(summary) سرعت LIKE را تأمین می‌کنند.
 */
export async function searchArticles(
  query: string,
  page = 1,
  pageSize = 12,
): Promise<{ items: ArticleCardData[]; total: number }> {
  const raw = query.trim();
  if (raw.length < 2) return { items: [], total: 0 };

  // گریزکاراکترهای ویژه LIKE (قبل از نرمال‌سازی؛ kb_normalize این نویسه‌ها را تغییر نمی‌دهد)
  const safe = raw.replace(/([%_\\])/g, '\\$1');
  const offset = (page - 1) * pageSize;

  const idRows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "Article"
    WHERE "status" = 'PUBLISHED'
      AND "publishedAt" IS NOT NULL AND "publishedAt" <= now()
      AND (
        kb_normalize("title")   LIKE '%' || kb_normalize(${safe}) || '%'
        OR kb_normalize("summary") LIKE '%' || kb_normalize(${safe}) || '%'
        OR kb_normalize("content") LIKE '%' || kb_normalize(${safe}) || '%'
      )
    ORDER BY "publishedAt" DESC
    LIMIT ${pageSize} OFFSET ${offset}
  `;
  const countRows = await prisma.$queryRaw<{ count: bigint }[]>`
    SELECT COUNT(*)::bigint AS count FROM "Article"
    WHERE "status" = 'PUBLISHED'
      AND "publishedAt" IS NOT NULL AND "publishedAt" <= now()
      AND (
        kb_normalize("title")   LIKE '%' || kb_normalize(${safe}) || '%'
        OR kb_normalize("summary") LIKE '%' || kb_normalize(${safe}) || '%'
        OR kb_normalize("content") LIKE '%' || kb_normalize(${safe}) || '%'
      )
  `;
  const total = Number(countRows[0]?.count ?? 0);
  if (idRows.length === 0) return { items: [], total };

  const rows = await prisma.article.findMany({
    where: { id: { in: idRows.map((r) => r.id) } },
    select: articleCardSelect,
  });
  // حفظ ترتیب SQL (تازه‌ترین اول)
  const byId = new Map(rows.map((r) => [r.id, r]));
  const items = idRows.map((r) => byId.get(r.id)).filter((x): x is ArticleCardData => Boolean(x));
  return { items, total };
}

/** افزایش بازدید (اتمیک) */
export async function incrementViews(articleId: string): Promise<void> {
  await prisma.article.update({ where: { id: articleId }, data: { views: { increment: 1 } } });
}

async function getSettingNum(key: string, fallback: number): Promise<number> {
  const row = await prisma.siteSetting.findUnique({ where: { key } });
  const n = Number(row?.value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}
