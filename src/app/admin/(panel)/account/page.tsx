import { requireAdmin } from '@/lib/auth';
import { changeOwnPasswordAction } from '../../actions';

export const metadata = { title: 'حساب کاربری من' };

const MESSAGES: Record<string, string> = { password_changed: 'رمز عبور تغییر کرد.' };

/** تغییر رمز حساب فعلی — برای همه مدیران */
export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; error?: string }>;
}) {
  const admin = await requireAdmin();
  const { msg, error } = await searchParams;

  return (
    <div className="max-w-md">
      <h1 className="text-xl font-extrabold text-navy-dark mb-5">حساب کاربری من</h1>

      <div className="bg-white border border-gray-200 rounded-2xl p-4 mb-6 text-sm space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-gray-500">نام کاربری</span>
          <span className="font-bold" dir="ltr">{admin.username}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-gray-500">نقش</span>
          <span className="font-bold">{admin.role === 'SUPER_ADMIN' ? 'ابرمدیر' : 'مدیر'}</span>
        </div>
      </div>

      {msg && MESSAGES[msg] && (
        <p className="mb-4 rounded-xl border border-brand-green/40 bg-brand-green/10 text-brand-green-dark text-sm p-3">{MESSAGES[msg]}</p>
      )}
      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-brand-red/40 bg-brand-red/10 text-brand-red-dark text-sm p-3">{error}</p>
      )}

      <form action={changeOwnPasswordAction} className="bg-white border border-gray-200 rounded-2xl p-4 space-y-4">
        <h2 className="font-bold text-sm text-navy-dark">تغییر رمز عبور</h2>
        <div>
          <label htmlFor="current" className="block text-sm font-bold text-gray-700 mb-1.5">رمز فعلی</label>
          <input id="current" name="currentPassword" type="password" required dir="ltr" autoComplete="current-password" className="w-full h-11 rounded-xl border border-gray-300 px-3 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20" />
        </div>
        <div>
          <label htmlFor="new1" className="block text-sm font-bold text-gray-700 mb-1.5">رمز جدید (حداقل ۸ نویسه، حرف + رقم)</label>
          <input id="new1" name="password" type="password" required dir="ltr" autoComplete="new-password" minLength={8} className="w-full h-11 rounded-xl border border-gray-300 px-3 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20" />
        </div>
        <div>
          <label htmlFor="new2" className="block text-sm font-bold text-gray-700 mb-1.5">تکرار رمز جدید</label>
          <input id="new2" name="password2" type="password" required dir="ltr" autoComplete="new-password" minLength={8} className="w-full h-11 rounded-xl border border-gray-300 px-3 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20" />
        </div>
        <button type="submit" className="h-11 px-8 rounded-xl bg-navy text-white font-bold text-sm hover:bg-navy-light transition-colors">
          تغییر رمز
        </button>
      </form>
    </div>
  );
}
