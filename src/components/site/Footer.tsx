import Link from 'next/link';
import { prisma } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { toPersianDigits } from '@/lib/format';

/** فوتر: برند، شعار، ناوبری، اطلاعات مالک — بدون لینک/اطلاعات جعلی */
export default async function Footer() {
  const [categories, settings] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { order: 'asc' },
      select: { slug: true, name: true },
    }),
    getSettings(),
  ]);
  const siteName = settings.site_name || 'خبر برتر';
  const slogan = settings.site_slogan || '';
  const owner = settings.site_owner || '';
  const about = settings.about_text || '';
  const persianYear = () =>
    toPersianDigits(new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year: 'numeric' }).format(new Date()));

  return (
    <footer className="no-print bg-navy text-white mt-12">
      <div className="mx-auto max-w-7xl px-4 py-10 grid gap-8 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-3">
            <img src="/logo.jpg" alt="" width={44} height={44} className="h-11 w-11 rounded-lg" />
            <div className="leading-tight">
              <div className="text-lg font-extrabold">{siteName}</div>
              <div className="text-xs text-white/70">{slogan}</div>
            </div>
          </div>
          {about && <p className="mt-4 text-sm text-white/80 leading-7 line-clamp-4">{about}</p>}
          {owner && (
            <p className="mt-3 text-sm text-white/90">
              مالک پایگاه خبری: <span className="font-bold">{owner}</span>
            </p>
          )}
        </div>

        <nav aria-label="دسته‌ها">
          <h2 className="font-bold mb-3">دسته‌های خبری</h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-white/85">
            {categories.slice(0, 12).map((c) => (
              <li key={c.slug}>
                <Link href={`/category/${c.slug}`} className="hover:text-white hover:underline">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="پیوندها">
          <h2 className="font-bold mb-3">پیوندها</h2>
          <ul className="space-y-2 text-sm text-white/85">
            <li>
              <Link href="/about" className="hover:text-white hover:underline">
                درباره ما
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-white hover:underline">
                تماس با ما
              </Link>
            </li>
            <li>
              <Link href="/search" className="hover:text-white hover:underline">
                جست‌وجو در اخبار
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/15">
        <div className="mx-auto max-w-7xl px-4 h-12 flex items-center justify-center text-xs text-white/60">
          © {persianYear()} {siteName} — همه حقوق محفوظ است.
        </div>
      </div>
    </footer>
  );
}
