import type { MetadataRoute } from 'next';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.SITE_URL ?? 'http://localhost:3000';
  const [categories, articles] = await Promise.all([
    prisma.category.findMany({ where: { isActive: true }, select: { slug: true } }),
    prisma.article.findMany({
      where: { status: 'PUBLISHED', publishedAt: { lte: new Date(), not: null } },
      orderBy: { updatedAt: 'desc' },
      take: 2000,
      select: { slug: true, updatedAt: true },
    }),
  ]);

  return [
    { url: siteUrl, changeFrequency: 'hourly', priority: 1 },
    { url: `${siteUrl}/about`, changeFrequency: 'monthly', priority: 0.3 },
    { url: `${siteUrl}/contact`, changeFrequency: 'monthly', priority: 0.3 },
    ...categories.map((c) => ({
      url: `${siteUrl}/category/${c.slug}`,
      changeFrequency: 'hourly' as const,
      priority: 0.8,
    })),
    ...articles.map((a) => ({
      url: `${siteUrl}/news/${a.slug}`,
      lastModified: a.updatedAt,
      changeFrequency: 'daily' as const,
      priority: 0.6,
    })),
  ];
}
