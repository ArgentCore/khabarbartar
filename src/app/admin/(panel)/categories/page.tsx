import { prisma } from '@/lib/db';
import { createCategoryAction, updateCategoryAction, deleteCategoryAction } from '../../actions';
import ConfirmButton from '@/components/admin/ConfirmButton';

export const metadata = { title: 'مدیریت دسته‌ها' };

const MESSAGES: Record<string, string> = {
  created: 'دسته ایجاد شد.',
  updated: 'دسته به‌روزرسانی شد.',
  deleted: 'دسته حذف شد.',
};

const inputCls =
  'w-full h-10 rounded-lg border border-gray-300 px-3 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20';

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; error?: string }>;
}) {
  const [{ msg, error }, categories] = await Promise.all([
    searchParams,
    prisma.category.findMany({
      orderBy: { order: 'asc' },
      include: { _count: { select: { articles: true } } },
    }),
  ]);

  return (
    <div className="max-w-3xl">
      <h1 className="text-xl font-extrabold text-navy-dark mb-5">مدیریت دسته‌ها</h1>

      {msg && MESSAGES[msg] && (
        <p className="mb-4 rounded-xl border border-brand-green/40 bg-brand-green/10 text-brand-green-dark text-sm p-3">{MESSAGES[msg]}</p>
      )}
      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-brand-red/40 bg-brand-red/10 text-brand-red-dark text-sm p-3">{error}</p>
      )}

      {/* ایجاد دسته */}
      <form action={createCategoryAction} className="bg-white border border-gray-200 rounded-2xl p-4 mb-6">
        <h2 className="font-bold text-sm text-navy-dark mb-3">دسته جدید</h2>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_90px_auto] gap-3 items-end">
          <div>
            <label htmlFor="name" className="block text-xs font-bold text-gray-600 mb-1">نام دسته</label>
            <input id="name" name="name" required className={inputCls} placeholder="مثال: ورزشی" />
          </div>
          <div>
            <label htmlFor="slug" className="block text-xs font-bold text-gray-600 mb-1">نشانی (لاتین)</label>
            <input id="slug" name="slug" required dir="ltr" className={`${inputCls} text-start`} placeholder="sports" />
          </div>
          <div>
            <label htmlFor="order" className="block text-xs font-bold text-gray-600 mb-1">ترتیب</label>
            <input id="order" name="order" type="number" min="0" defaultValue="99" className={`${inputCls} text-center`} />
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs cursor-pointer select-none">
              <input type="checkbox" name="isActive" defaultChecked className="h-4 w-4 accent-[#002359]" />
              فعال
            </label>
            <button type="submit" className="h-10 px-4 rounded-lg bg-navy text-white text-sm font-bold hover:bg-navy-light">
              افزودن
            </button>
          </div>
        </div>
      </form>

      {/* فهرست دسته‌ها */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <ul>
          {categories.map((c) => (
            <li key={c.id} className="border-b border-gray-100 last:border-0">
              <form action={updateCategoryAction} className="flex flex-wrap items-center gap-2 px-4 py-3">
                <input type="hidden" name="id" value={c.id} />
                <input name="name" defaultValue={c.name} required className={`${inputCls} flex-1 min-w-32`} aria-label={`نام دسته ${c.name}`} />
                <input name="slug" dir="ltr" defaultValue={c.slug} required className={`${inputCls} w-36 text-start`} aria-label="نشانی" />
                <input name="order" type="number" min="0" defaultValue={c.order} className={`${inputCls} w-16 text-center`} aria-label="ترتیب" />
                <label className="flex items-center gap-1.5 text-xs cursor-pointer select-none">
                  <input type="checkbox" name="isActive" defaultChecked={c.isActive} className="h-4 w-4 accent-[#002359]" />
                  فعال
                </label>
                <span className="text-[11px] text-gray-400">{c._count.articles} خبر</span>
                <button type="submit" className="text-xs border border-gray-300 rounded-lg px-3 py-1.5 hover:border-navy hover:text-navy">
                  ذخیره
                </button>
              </form>
              <div className="px-4 pb-3 -mt-1">
                <form action={deleteCategoryAction}>
                  <input type="hidden" name="id" value={c.id} />
                  <ConfirmButton
                    message={`حذف دسته «${c.name}»؟`}
                    className="text-[11px] text-brand-red-dark hover:underline"
                  >
                    حذف دسته
                  </ConfirmButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
