import { redirect } from 'next/navigation';
import { needsSuperAdminSetup } from '@/lib/auth';
import { setupAction } from '../actions';

export const metadata = { title: 'راه‌اندازی اولیه' };

export const dynamic = 'force-dynamic';

/** صفحه ایجاد اولین ابرمدیر — فقط تا قبل از وجود ابرمدیر فعال؛ نیاز به SETUP_SECRET */
export default async function SetupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (!(await needsSuperAdminSetup())) redirect('/admin/login');
  const { error } = await searchParams;

  return (
    <div className="flex-1 flex items-center justify-center bg-gradient-to-b from-navy to-navy-dark px-4 py-16">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
        <h1 className="text-xl font-extrabold text-navy-dark mb-2">راه‌اندازی اولیه پنل مدیریت</h1>
        <p className="text-sm text-gray-600 mb-6 leading-6">
          کد راه‌اندازی مقدار <code dir="ltr" className="bg-offwhite px-1 rounded">SETUP_SECRET</code> در فایل
          <code dir="ltr" className="bg-offwhite px-1 rounded"> .env </code> است. پس از ایجاد ابرمدیر، این صفحه برای همیشه قفل می‌شود.
        </p>

        {error && (
          <p role="alert" className="mb-4 rounded-xl border border-brand-red/40 bg-brand-red/10 text-brand-red-dark text-sm p-3">
            {error}
          </p>
        )}

        <form action={setupAction} className="space-y-4">
          <div>
            <label htmlFor="secret" className="block text-sm font-bold text-gray-700 mb-1.5">
              کد راه‌اندازی (SETUP_SECRET)
            </label>
            <input id="secret" name="secret" type="password" required dir="ltr" className="w-full h-11 rounded-xl border border-gray-300 px-3 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20" />
          </div>
          <div>
            <label htmlFor="username" className="block text-sm font-bold text-gray-700 mb-1.5">
              نام کاربری ابرمدیر
            </label>
            <input id="username" name="username" type="text" required dir="ltr" autoComplete="username" className="w-full h-11 rounded-xl border border-gray-300 px-3 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20" />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-bold text-gray-700 mb-1.5">
              رمز عبور (حداقل ۸ نویسه، شامل حرف و رقم)
            </label>
            <input id="password" name="password" type="password" required dir="ltr" autoComplete="new-password" minLength={8} className="w-full h-11 rounded-xl border border-gray-300 px-3 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20" />
          </div>
          <button type="submit" className="w-full h-11 rounded-xl bg-brand-green text-white font-bold text-sm hover:bg-brand-green-dark transition-colors">
            ایجاد حساب ابرمدیر
          </button>
        </form>
      </div>
    </div>
  );
}
