import { prisma } from '@/lib/db';
import { jalaliDate } from '@/lib/format';
import { requireSuperAdmin } from '@/lib/auth';
import { createAdminAction, changeRoleAction, toggleAdminAction, resetPasswordAction, deleteAdminAction } from '../../actions';
import ConfirmButton from '@/components/admin/ConfirmButton';

export const metadata = { title: 'مدیریت مدیران' };

const MESSAGES: Record<string, string> = {
  created: 'حساب مدیر ایجاد شد.',
  updated: 'تغییرات اعمال شد.',
  deleted: 'حساب حذف شد.',
};

const ROLE_LABEL: Record<string, string> = { SUPER_ADMIN: 'ابرمدیر', ADMIN: 'مدیر' };

const inputCls =
  'w-full h-10 rounded-lg border border-gray-300 px-3 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20';

/** فقط ابرمدیر؛ بررسی هم در این صفحه و هم در هر اکشن تکرار می‌شود */
export default async function AdminsPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; error?: string }>;
}) {
  const me = await requireSuperAdmin();
  const [{ msg, error }, admins] = await Promise.all([
    searchParams,
    prisma.adminUser.findMany({ orderBy: { createdAt: 'asc' } }),
  ]);
  const activeSupers = admins.filter((a) => a.role === 'SUPER_ADMIN' && a.isActive).length;

  return (
    <div className="max-w-4xl">
      <h1 className="text-xl font-extrabold text-navy-dark mb-1">مدیریت مدیران</h1>
      <p className="text-xs text-gray-500 mb-5">
        فقط ابرمدیر به این بخش دسترسی دارد. حداقل یک ابرمدیر فعال همیشه باید باقی بماند.
      </p>

      {msg && MESSAGES[msg] && (
        <p className="mb-4 rounded-xl border border-brand-green/40 bg-brand-green/10 text-brand-green-dark text-sm p-3">{MESSAGES[msg]}</p>
      )}
      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-brand-red/40 bg-brand-red/10 text-brand-red-dark text-sm p-3">{error}</p>
      )}

      {/* ایجاد حساب جدید */}
      <form action={createAdminAction} className="bg-white border border-gray-200 rounded-2xl p-4 mb-6">
        <h2 className="font-bold text-sm text-navy-dark mb-3">ایجاد حساب مدیر جدید</h2>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
          <div>
            <label htmlFor="username" className="block text-xs font-bold text-gray-600 mb-1">نام کاربری (لاتین)</label>
            <input id="username" name="username" required dir="ltr" autoComplete="off" className={`${inputCls} text-start`} />
          </div>
          <div>
            <label htmlFor="password" className="block text-xs font-bold text-gray-600 mb-1">رمز عبور (حداقل ۸ نویسه، حرف + رقم)</label>
            <input id="password" name="password" type="password" required dir="ltr" autoComplete="new-password" minLength={8} className={`${inputCls} text-start`} />
          </div>
          <div className="flex items-end gap-3">
            <div>
              <label htmlFor="role" className="block text-xs font-bold text-gray-600 mb-1">نقش</label>
              <select id="role" name="role" defaultValue="ADMIN" className={inputCls}>
                <option value="ADMIN">مدیر</option>
                <option value="SUPER_ADMIN">ابرمدیر</option>
              </select>
            </div>
            <button type="submit" className="h-10 px-4 rounded-lg bg-navy text-white text-sm font-bold hover:bg-navy-light">
              ایجاد
            </button>
          </div>
        </div>
      </form>

      {/* فهرست مدیران */}
      <div className="space-y-3">
        {admins.map((a) => {
          const isSelf = a.id === me.id;
          const lastSuper = a.role === 'SUPER_ADMIN' && activeSupers <= 1;
          return (
            <div key={a.id} className="bg-white border border-gray-200 rounded-2xl p-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="font-bold text-gray-800" dir="ltr">{a.username}</span>
                {isSelf && <span className="text-[11px] text-gray-400">شما</span>}
                <span className={`text-[11px] font-bold rounded-md px-2 py-1 ${a.role === 'SUPER_ADMIN' ? 'bg-brand-red/10 text-brand-red-dark' : 'bg-navy/10 text-navy'}`}>
                  {ROLE_LABEL[a.role]}
                </span>
                <span className={`text-[11px] font-bold rounded-md px-2 py-1 ${a.isActive ? 'bg-brand-green/10 text-brand-green-dark' : 'bg-gray-100 text-gray-500'}`}>
                  {a.isActive ? 'فعال' : 'غیرفعال'}
                </span>
                <span className="text-[11px] text-gray-400">آخرین ورود: {a.lastLoginAt ? jalaliDate(a.lastLoginAt) : '—'}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2 mt-3">
                {a.role === 'ADMIN' && (
                  <form action={changeRoleAction}>
                    <input type="hidden" name="id" value={a.id} />
                    <input type="hidden" name="role" value="SUPER_ADMIN" />
                    <ConfirmButton message={`«${a.username}» به ابرمدیر ارتقا یابد؟`} className="text-xs border border-gray-300 rounded-lg px-2.5 py-1.5 hover:border-brand-red hover:text-brand-red-dark">
                      ارتقا به ابرمدیر
                    </ConfirmButton>
                  </form>
                )}
                {a.role === 'SUPER_ADMIN' && !lastSuper && (
                  <form action={changeRoleAction}>
                    <input type="hidden" name="id" value={a.id} />
                    <input type="hidden" name="role" value="ADMIN" />
                    <ConfirmButton message={`نقش «${a.username}» به مدیر عادی تغییر کند؟`} className="text-xs border border-gray-300 rounded-lg px-2.5 py-1.5 hover:border-navy hover:text-navy">
                      تغییر به مدیر
                    </ConfirmButton>
                  </form>
                )}
                {a.role === 'SUPER_ADMIN' && lastSuper && (
                  <span className="text-[11px] text-gray-400">آخرین ابرمدیر فعال — قابل تغییر نیست</span>
                )}

                {!isSelf && (
                  <form action={toggleAdminAction}>
                    <input type="hidden" name="id" value={a.id} />
                    <ConfirmButton
                      message={a.isActive ? `حساب «${a.username}» غیرفعال شود؟ نشست‌های فعال او بسته می‌شود.` : `حساب «${a.username}» فعال شود؟`}
                      className={`text-xs border rounded-lg px-2.5 py-1.5 ${a.isActive ? 'border-amber-400 text-amber-700 hover:bg-amber-50' : 'border-brand-green/50 text-brand-green-dark hover:bg-brand-green/10'}`}
                    >
                      {a.isActive ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
                    </ConfirmButton>
                  </form>
                )}

                <details className="relative">
                  <summary className="cursor-pointer select-none list-none text-xs border border-gray-300 rounded-lg px-2.5 py-1.5 hover:border-navy">
                    تغییر رمز
                  </summary>
                  <form action={resetPasswordAction} className="absolute end-0 mt-1 w-72 bg-white border border-gray-200 rounded-xl shadow-lg p-3 z-10 flex items-center gap-2">
                    <input type="hidden" name="id" value={a.id} />
                    <input name="password" type="password" required dir="ltr" minLength={8} autoComplete="new-password" placeholder="رمز جدید" aria-label="رمز جدید" className={inputCls} />
                    <button type="submit" className="h-10 shrink-0 px-3 rounded-lg bg-navy text-white text-xs font-bold">
                      ثبت
                    </button>
                  </form>
                </details>

                {!isSelf && !(a.role === 'SUPER_ADMIN' && activeSupers <= 1) && (
                  <form action={deleteAdminAction}>
                    <input type="hidden" name="id" value={a.id} />
                    <ConfirmButton
                      message={`حساب «${a.username}» برای همیشه حذف شود؟`}
                      className="text-xs border border-brand-red/50 text-brand-red-dark rounded-lg px-2.5 py-1.5 hover:bg-brand-red/10"
                    >
                      حذف
                    </ConfirmButton>
                  </form>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
