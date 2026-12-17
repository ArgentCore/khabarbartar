import type { Metadata } from 'next';
import './globals.css';
import { getSettings } from '@/lib/settings';

export async function generateMetadata(): Promise<Metadata> {
  // اگر پایگاه داده موقتاً در دسترس نباشد، ساخت/رندر صفحه ۴۰۴ نباید شکست بخورد
  let settings: Record<string, string> = {};
  try {
    settings = await getSettings();
  } catch {
    settings = {};
  }
  const siteName = settings.site_name || 'خبر برتر';
  const slogan = settings.site_slogan || 'سرعت و دقت، رمز صحت';
  return {
    metadataBase: new URL(process.env.SITE_URL ?? 'http://localhost:3000'),
    title: {
      default: `${siteName} | ${slogan}`,
      template: `%s | ${siteName}`,
    },
    description: settings.about_text?.slice(0, 160) || 'پایگاه خبری خبر برتر',
    openGraph: {
      type: 'website',
      siteName,
      locale: 'fa_IR',
    },
  };
}

/** لایوت ریشه — فقط اسکلت HTML؛ هدر/فوتر عمومی در (site)/layout.tsx است */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body className="min-h-screen flex flex-col bg-white text-ink antialiased">{children}</body>
    </html>
  );
}
