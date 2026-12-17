import Link from 'next/link';
import { prisma } from '@/lib/db';
import { jalaliDate, toPersianDigits } from '@/lib/format';
import { deleteArticleAction, setArticleStatusAction } from '../../actions';
import ConfirmButton from '@/components/admin/ConfirmButton';

export const metadata = { title: 'مدیریت اخبار' };

const PAGE_SIZE = 20;
const STATUS_LABEL: Record<string, string> = { DRAFT: 'پیش‌نویس', PUBLISHED: 'منتشرشده', ARCHIVED: 'آرشیو' };
const STATUS_STYLE: Record<string, string> = {
  DRAFT: 'bg-amber-100 text-amber-800',
  PUBLISHED: 'bg-brand-green/10 text-brand-green-dark',
  ARCHIVED: 'bg-gray-100 text-gray-500',
};
const MESSAGES: Record<string, string> = {
  saved: 'خبر با موفقیت ذخیره شد.',
  published: 'خبر منتشر شد و اکنون در سایت عمومی است.',
  deleted: 'خبر حذف شد.',
  updated: 'تغییر وضعیت انجام شد.',
};

export default async function ArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string; msg?: string; error?: string }>;
}) {
  const { status, page: pageParam, msg, error } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const validStatus = status === 'PUBLISHED' || status === 'DRAFT' || status === 'ARCHIVED' ? status : undefined;

  const where = validStatus ? { status: validStatus as 'PUBLISHED' | 'DRAFT' | 'ARCHIVED' } : {};
  const [items, total, publishedCount, draftCount, archivedCount] = await Promise.all([
    prisma.article.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      take: PAGE_SIZE,
      skip: (page - 1) * PAGE_SIZE,
      select: {
        id: true, slug: true, title: true, status: true, publishedAt: true, views: true,
        category: { select: { name: true } },
      },
    }),
    prisma.article.count({ where }),
    prisma.article.count({ where: { status: 'PUBLISHED' } }),
    prisma.article.count({ where: { status: 'DRAFT' } }),
    prisma.article.count({ where: { status: 'ARCHIVED' } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const tabs = [
    { key: '', label: 'همه', count: publishedCount + draftCount + archivedCount },
    { key: 'PUBLISHED', label: 'منتشرشده', count: publishedCount },
    { key: 'DRAFT', label: 'پیش‌نویس', count: draftCount },
    { key: 'ARCHIVED', label: 'آرشیو', count: archivedCount },
  ];

  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <h1 className="text-xl font-extrabold text-navy-dark">مدیریت اخبار</h1>
        <Link href="/admin/articles/new" className="ms-auto text-sm font-bold bg-navy text-white px-4 py-2.5 rounded-xl hover:bg-navy-light transition-colors">
          + خبر جدید
        </Link>
      </div>

      {msg && MESSAGES[msg] && (
        <p className="mb-4 rounded-xl border border-brand-green/40 bg-brand-green/10 text-brand-green-dark text-sm p-3">{MESSAGES[msg]}</p>
      )}
      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-brand-red/40 bg-brand-red/10 text-brand-red-dark text-sm p-3">{error}</p>
      )}

      <div className="flex gap-2 mb-4">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/admin/articles${t.key ? `?status=${t.key}` : ''}`}
            className={`text-sm rounded-xl px-3.5 py-2 border transition-colors ${
              (validStatus ?? '') === t.key
                ? 'bg-navy text-white border-navy font-bold'
                : 'bg-white border-gray-300 hover:border-navy'
            }`}
          >
            {t.label} <span className="text-xs opacity-70">({t.count})</span>
          </Link>
        ))}
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        {items.length === 0 ? (
          <p className="p-10 text-center text-sm text-gray-500">خبری در این بخش نیست.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-offwhite text-xs text-gray-500">
                  <th className="text-start font-bold px-4 py-3">عنوان</th>
                  <th className="text-start font-bold px-3 py-3">دسته</th>
                  <th className="text-start font-bold px-3 py-3">وضعیت</th>
                  <th className="text-start font-bold px-3 py-3 hidden md:table-cell">انتشار</th>
                  <th className="text-start font-bold px-3 py-3 hidden sm:table-cell">بازدید</th>
                  <th className="text-start font-bold px-3 py-3">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.id} className="border-t border-gray-100 align-middle">
                    <td className="px-4 py-3 max-w-xs">
                      <Link href={`/admin/articles/${a.id}/edit`} className="font-bold text-gray-800 hover:text-navy-light line-clamp-1">
                        {a.title}
                      </Link>
                      <span className="block text-[11px] text-gray-400 mt-0.5" dir="ltr">/news/{a.slug}</span>
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-600 whitespace-nowrap">{a.category.name}</td>
                    <td className="px-3 py-3">
                      <span className={`text-[11px] font-bold rounded-md px-2 py-1 whitespace-nowrap ${STATUS_STYLE[a.status]}`}>
                        {STATUS_LABEL[a.status]}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-500 whitespace-nowrap hidden md:table-cell">
                      {jalaliDate(a.publishedAt) || '—'}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-500 hidden sm:table-cell">{toPersianDigits(a.views)}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1.5 whitespace-nowrap">
                        <Link href={`/admin/articles/${a.id}/edit`} className="text-xs border border-gray-300 rounded-lg px-2 py-1.5 hover:border-navy hover:text-navy">
                          ویرایش
                        </Link>
                        <Link href={`/admin/articles/${a.id}/preview`} className="text-xs border border-gray-300 rounded-lg px-2 py-1.5 hover:border-navy hover:text-navy">
                          پیش‌نمایش
                        </Link>
                        {a.status !== 'PUBLISHED' && (
                          <form action={setArticleStatusAction}>
                            <input type="hidden" name="id" value={a.id} />
                            <input type="hidden" name="status" value="PUBLISHED" />
                            <ConfirmButton
                              message={`انتشار «${a.title}» را تأیید می‌کنید؟`}
                              className="text-xs rounded-lg px-2 py-1.5 bg-brand-green text-white font-bold hover:bg-brand-green-dark"
                            >
                              انتشار
                            </ConfirmButton>
                          </form>
                        )}
                        {a.status === 'PUBLISHED' && (
                          <form action={setArticleStatusAction}>
                            <input type="hidden" name="id" value={a.id} />
                            <input type="hidden" name="status" value="DRAFT" />
                            <button type="submit" className="text-xs border border-amber-400 text-amber-700 rounded-lg px-2 py-1.5 hover:bg-amber-50">
                              لغو انتشار
                            </button>
                          </form>
                        )}
                        <form action={deleteArticleAction}>
                          <input type="hidden" name="id" value={a.id} />
                          <ConfirmButton
                            message={`حذف کامل «${a.title}» — این عملیات برگشت‌پذیر نیست!`}
                            className="text-xs border border-brand-red/50 text-brand-red-dark rounded-lg px-2 py-1.5 hover:bg-brand-red/10"
                          >
                            حذف
                          </ConfirmButton>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-5">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
            const qs = new URLSearchParams();
            if (validStatus) qs.set('status', validStatus);
            if (p > 1) qs.set('page', String(p));
            const href = `/admin/articles${qs.toString() ? `?${qs.toString()}` : ''}`;
            return p === page ? (
              <span key={p} className="px-3 py-1.5 rounded-lg bg-navy text-white text-sm font-bold">{toPersianDigits(p)}</span>
            ) : (
              <Link key={p} href={href} className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm hover:bg-offwhite">{toPersianDigits(p)}</Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
