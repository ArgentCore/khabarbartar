import { redirect } from 'next/navigation';
import { getCurrentAdmin, needsSuperAdminSetup } from '@/lib/auth';
import { loginAction } from '../actions';

export const metadata = { title: 'ورود به پنل مدیریت' };

export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  // اگر نشست معتبر وجود دارد، مستقیم به داشبورد
  const admin = await getCurrentAdmin();
  if (admin) redirect('/admin');

  const [{ error }, needsSetup] = await Promise.all([searchParams, needsSuperAdminSetup()]);

  return (
    <div className="flex-1 flex items-center justify-center bg-gradient-to-b from-navy to-navy-dark px-4 py-16">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
        <div className="flex flex-col items-center gap-3 mb-6">
          <img src="/logo.jpg" alt="لوگوی خبر برتر" width={56} height={56} className="h-14 w-14 rounded-xl" />
          <h1 className="text-xl font-extrabold text-navy-dark">ورود به پنل مدیریت</h1>
        </div>

        {needsSetup && (
          <div className="mb-4 rounded-xl border border-brand-green/40 bg-brand-green/10 text-sm p-3 text-brand-green-dark">
            راه‌اندازی اولیه انجام نشده است.{' '}
            <a href="/admin/setup" className="font-bold underline underline-offset-4">
              ایجاد حساب ابرمدیر
            </a>
          </div>
        )}

        {error && (
          <p role="alert" className="mb-4 rounded-xl border border-brand-red/40 bg-brand-red/10 text-brand-red-dark text-sm p-3">
            {error}
          </p>
        )}

        <form action={loginAction} className="space-y-4">
          <div>
            <label htmlFor="username" className="block text-sm font-bold text-gray-700 mb-1.5">
              نام کاربری
            </label>
            <input
              id="username"
              name="username"
              type="text"
              required
              autoComplete="username"
              dir="ltr"
              className="w-full h-11 rounded-xl border border-gray-300 px-3 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-bold text-gray-700 mb-1.5">
              رمز عبور
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              dir="ltr"
              className="w-full h-11 rounded-xl border border-gray-300 px-3 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
            />
          </div>
          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-navy text-white font-bold text-sm hover:bg-navy-light transition-colors"
          >
            ورود
          </button>
        </form>
      </div>
    </div>
  );
}
