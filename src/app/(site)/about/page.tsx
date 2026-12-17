import { getSettings } from '@/lib/settings';

export const metadata = { title: 'درباره ما' };

export const dynamic = 'force-dynamic';

export default async function AboutPage() {
  const settings = await getSettings();
  const about = settings.about_text || '';
  const owner = settings.site_owner || '';

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-extrabold text-navy-dark mb-6">درباره ما</h1>
      <div className="bg-offwhite border border-gray-200 rounded-2xl p-6 sm:p-8 leading-8 text-gray-700">
        {about || 'این متن هنوز تنظیم نشده است.'}
      </div>
      {owner && (
        <p className="mt-4 text-sm text-gray-600">
          مالک پایگاه خبری: <span className="font-bold text-navy">{owner}</span>
        </p>
      )}
    </div>
  );
}
