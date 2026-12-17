import Link from 'next/link';
import { prisma } from '@/lib/db';
import { jalaliDateTime } from '@/lib/format';

export const metadata = { title: 'داشبورد' };

const STATUS_LABEL: Record<string, string> = { DRAFT: 'پیش‌نویس', PUBLISHED: 'منتشرشده', ARCHIVED: 'آرشیو' };
const STATUS_STYLE: Record<string, string> = {
  DRAFT: 'bg-amber-100 text-amber-800',
  PUBLISHED: 'bg-brand-green/10 text-brand-green-dark',
  ARCHIVED: 'bg-gray-100 text-gray-500',
};

export default async function AdminDashboard() {
  const [published, drafts, archived, mediaCount, recent] = await Promise.all([
    prisma.article.count({ where: { status: 'PUBLISHED' } }),
    prisma.article.count({ where: { status: 'DRAFT' } }),
    prisma.article.count({ where: { status: 'ARCHIVED' } }),
    prisma.mediaAsset.count(),
    prisma.article.findMany({
      orderBy: { updatedAt: 'desc' },
      take: 8,
      select: {
        id: true, slug: true, title: true, status: true, publishedAt: true, updatedAt: true,
        category: { select: { name: true } },
      },
    }),
  ]);

  const stats = [
    { label: 'خبرهای منتشرشده', value: published, href: '/admin/articles?status=PUBLISHED', color: 'text-brand-green-dark' },
    { label: 'پیش‌نویس‌ها', value: drafts, href: '/admin/articles?status=DRAFT', color: 'text-amber-700' },
    { label: 'آرشیو', value: archived, href: '/admin/articles?status=ARCHIVED', color: 'text-gray-500' },
    { label: 'رسانه‌ها', value: mediaCount, href: '/admin/media', color: 'text-navy' },
  ];

  return (
    <div>
      <h1 className="text-xl font-extrabold text-navy-dark mb-5">داشبورد</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="bg-white border border-gray-200 rounded-2xl p-4 hover:border-navy transition-colors">
            <div className={`text-3xl font-extrabold ${s.color}`}>{s.value}</div>
            <div className="text-xs text-gray-500 mt-1">{s.label}</div>
          </Link>
        ))}
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-200 flex items-center">
          <h2 className="font-bold text-sm text-navy-dark">آخرین تغییرات اخبار</h2>
          <Link href="/admin/articles/new" className="ms-auto text-xs font-bold bg-navy text-white px-3 py-2 rounded-lg hover:bg-navy-light transition-colors">
            + خبر جدید
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="p-8 text-center text-sm text-gray-500">هنوز خبری ثبت نشده است. با «خبر جدید» شروع کنید.</p>
        ) : (
          <ul>
            {recent.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 last:border-0 text-sm">
                <Link href={`/admin/articles/${a.id}/edit`} className="font-bold text-gray-800 hover:text-navy-light line-clamp-1 flex-1 min-w-0">
                  {a.title}
                </Link>
                <span className="text-xs text-gray-500 hidden sm:block">{a.category.name}</span>
                <span className={`text-[11px] font-bold rounded-md px-2 py-1 ${STATUS_STYLE[a.status]}`}>
                  {STATUS_LABEL[a.status]}
                </span>
                <span className="text-[11px] text-gray-400 hidden md:block w-36 text-end">{jalaliDateTime(a.updatedAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
