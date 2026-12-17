import { randomUUID } from 'node:crypto';
import { prisma } from '@/lib/db';
import ArticleForm from '@/components/admin/ArticleForm';

export const metadata = { title: 'خبر جدید' };

export default async function NewArticlePage() {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { order: 'asc' },
    select: { id: true, name: true },
  });
  const suggestedSlug = `khabar-${randomUUID().replace(/-/g, '').slice(0, 5)}`;

  return (
    <div>
      <h1 className="text-xl font-extrabold text-navy-dark mb-5">خبر جدید</h1>
      <ArticleForm categories={categories} initial={{ slug: suggestedSlug }} />
    </div>
  );
}
