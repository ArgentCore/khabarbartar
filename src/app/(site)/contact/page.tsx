import { getSettings } from '@/lib/settings';

export const metadata = { title: 'تماس با ما' };

export const dynamic = 'force-dynamic';

/** فیلدهای خالی تماس نمایش داده نمی‌شوند (بدون اطلاعات جعلی) */
export default async function ContactPage() {
  const settings = await getSettings();
  const rows = [
    { label: 'ایمیل', value: settings.contact_email, href: (v: string) => `mailto:${v}` },
    { label: 'تلفن', value: settings.contact_phone, href: null },
    { label: 'نشانی', value: settings.contact_address, href: null },
  ].filter((r) => r.value);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-extrabold text-navy-dark mb-6">تماس با ما</h1>
      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 p-10 text-center text-gray-500">
          اطلاعات تماس هنوز درج نشده است. این بخش از پنل مدیریت (تنظیمات) قابل ویرایش است.
        </div>
      ) : (
        <dl className="bg-offwhite border border-gray-200 rounded-2xl p-6 sm:p-8 space-y-4">
          {rows.map((r) => (
            <div key={r.label} className="flex items-baseline gap-3">
              <dt className="text-sm font-bold text-navy w-20 shrink-0">{r.label}:</dt>
              <dd className="text-gray-700">
                {r.href ? (
                  <a href={r.href(r.value)} className="text-navy-light underline underline-offset-4">
                    {r.value}
                  </a>
                ) : (
                  r.value
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
