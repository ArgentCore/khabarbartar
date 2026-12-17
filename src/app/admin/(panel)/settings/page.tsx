import { requireSuperAdmin } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { saveSettingsAction } from '../../actions';

export const metadata = { title: 'تنظیمات سایت' };

const MESSAGES: Record<string, string> = { saved: 'تنظیمات ذخیره شد.' };

const inputCls =
  'w-full h-11 rounded-xl border border-gray-300 px-3 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20';
const labelCls = 'block text-sm font-bold text-gray-700 mb-1.5';

/** تنظیمات برند/تماس/تیکر — فقط ابرمدیر */
export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; error?: string }>;
}) {
  await requireSuperAdmin();
  const [{ msg, error }, s] = await Promise.all([searchParams, getSettings()]);

  return (
    <div className="max-w-3xl">
      <h1 className="text-xl font-extrabold text-navy-dark mb-5">تنظیمات سایت</h1>

      {msg && MESSAGES[msg] && (
        <p className="mb-4 rounded-xl border border-brand-green/40 bg-brand-green/10 text-brand-green-dark text-sm p-3">{MESSAGES[msg]}</p>
      )}
      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-brand-red/40 bg-brand-red/10 text-brand-red-dark text-sm p-3">{error}</p>
      )}

      <form action={saveSettingsAction} className="space-y-6">
        <section className="bg-white border border-gray-200 rounded-2xl p-4 space-y-4">
          <h2 className="font-bold text-sm text-navy-dark">هویت برند</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="site_name" className={labelCls}>نام سایت</label>
              <input id="site_name" name="site_name" required defaultValue={s.site_name} className={inputCls} />
            </div>
            <div>
              <label htmlFor="site_slogan" className={labelCls}>شعار</label>
              <input id="site_slogan" name="site_slogan" defaultValue={s.site_slogan} className={inputCls} />
            </div>
          </div>
          <div>
            <label htmlFor="site_owner" className={labelCls}>مالک پایگاه خبری</label>
            <input id="site_owner" name="site_owner" defaultValue={s.site_owner} className={inputCls} />
          </div>
          <div>
            <label htmlFor="about_text" className={labelCls}>متن «درباره ما»</label>
            <textarea id="about_text" name="about_text" rows={5} defaultValue={s.about_text} className={`${inputCls} h-auto py-2.5 leading-7`} />
          </div>
        </section>

        <section className="bg-white border border-gray-200 rounded-2xl p-4 space-y-4">
          <h2 className="font-bold text-sm text-navy-dark">اطلاعات تماس</h2>
          <p className="text-xs text-gray-500 -mt-2">هر فیلدی که خالی بماند، در صفحه «تماس با ما» نمایش داده نمی‌شود.</p>
          <div>
            <label htmlFor="contact_email" className={labelCls}>ایمیل</label>
            <input id="contact_email" name="contact_email" type="email" dir="ltr" defaultValue={s.contact_email} className={`${inputCls} text-start`} />
          </div>
          <div>
            <label htmlFor="contact_phone" className={labelCls}>تلفن</label>
            <input id="contact_phone" name="contact_phone" defaultValue={s.contact_phone} className={inputCls} />
          </div>
          <div>
            <label htmlFor="contact_address" className={labelCls}>نشانی</label>
            <input id="contact_address" name="contact_address" defaultValue={s.contact_address} className={inputCls} />
          </div>
        </section>

        <section className="bg-white border border-gray-200 rounded-2xl p-4 space-y-4">
          <h2 className="font-bold text-sm text-navy-dark">نوار خبر فوری</h2>
          <p className="text-xs text-gray-500 -mt-2">
            قاعده نمایش: تازه‌ترین خبرهای منتشرشده در بازه زمانی زیر که گزینه «نمایش در نوار فوری» دارند. پیش‌نویس و آرشیو هرگز نمایش داده نمی‌شوند.
          </p>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ticker_window_hours" className={labelCls}>بازه زمانی (ساعت)</label>
              <input id="ticker_window_hours" name="ticker_window_hours" type="number" min="1" max="168" required defaultValue={s.ticker_window_hours} className={inputCls} />
            </div>
            <div>
              <label htmlFor="ticker_max_items" className={labelCls}>حداکثر تعداد خبر</label>
              <input id="ticker_max_items" name="ticker_max_items" type="number" min="1" max="30" required defaultValue={s.ticker_max_items} className={inputCls} />
            </div>
          </div>
        </section>

        <button type="submit" className="h-11 px-8 rounded-xl bg-navy text-white font-bold text-sm hover:bg-navy-light transition-colors">
          ذخیره تنظیمات
        </button>
      </form>
    </div>
  );
}
