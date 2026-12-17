import Link from 'next/link';
import { prisma } from '@/lib/db';
import { jalaliShort } from '@/lib/format';
import { getSettings } from '@/lib/settings';

/** هدر عمومی سایت: نوار برند + لوگو + جست‌وجو + منوی دسته‌ها (بدون جاوااسکریپت) */
export default async function Header() {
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

  return (
    <header className="no-print">
      {/* نوار بالا: شعار و تاریخ */}
      <div className="bg-navy-dark text-white text-xs sm:text-sm">
        <div className="mx-auto max-w-7xl px-4 flex items-center justify-between h-8">
          <span className="font-medium">{slogan}</span>
          <span suppressHydrationWarning>{jalaliShort(new Date())}</span>
        </div>
      </div>

      {/* نوار اصلی: لوگو و جست‌وجو */}
      <div className="bg-white border-b border-gray-200">
        <div className="mx-auto max-w-7xl px-4 py-3 flex items-center gap-4">
          <Link href="/" className="flex items-center gap-3 shrink-0">
            {/* لوگوی اصلی — جایگزینی: فایل public/logo.jpg */}
            <img
              src="/logo.jpg"
              alt={`لوگوی ${siteName}`}
              width={52}
              height={52}
              className="h-13 w-13 rounded-lg object-cover"
            />
            <span className="leading-tight">
              <span className="block text-xl sm:text-2xl font-extrabold text-navy">{siteName}</span>
              <span className="block text-[11px] sm:text-xs text-gray-500">{slogan}</span>
            </span>
          </Link>

          <form action="/search" method="get" role="search" className="ms-auto flex-1 max-w-md">
            <div className="relative">
              <input
                type="search"
                name="q"
                placeholder="جست‌وجوی خبر…"
                aria-label="جست‌وجوی خبر"
                className="w-full h-10 rounded-full border border-gray-300 bg-offwhite ps-4 pe-11 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
              />
              <button
                type="submit"
                aria-label="جست‌وجو"
                className="absolute end-1 top-1 h-8 w-8 rounded-full bg-navy text-white flex items-center justify-center hover:bg-navy-light transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2.2" />
                  <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* نوار دسته‌ها */}
      <nav aria-label="دسته‌های خبری" className="bg-navy text-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4">
          {/* دسکتاپ */}
          <ul className="hidden md:flex items-center gap-1 h-11 text-sm font-medium overflow-x-auto no-scrollbar">
            <li>
              <Link href="/" className="px-3 h-11 flex items-center hover:bg-navy-light transition-colors">
                صفحه اصلی
              </Link>
            </li>
            {categories.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/category/${c.slug}`}
                  className="px-3 h-11 flex items-center whitespace-nowrap hover:bg-navy-light transition-colors"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
          {/* موبایل: منوی بازشدنی با details (بدون JS) */}
          <details className="md:hidden">
            <summary className="h-11 flex items-center gap-2 cursor-pointer list-none select-none font-medium">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
              دسته‌های خبری
            </summary>
            <ul className="grid grid-cols-2 xs:grid-cols-3 gap-1 pb-3 text-sm">
              <li>
                <Link href="/" className="block px-3 py-2 rounded-md hover:bg-navy-light">
                  صفحه اصلی
                </Link>
              </li>
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link href={`/category/${c.slug}`} className="block px-3 py-2 rounded-md hover:bg-navy-light">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </nav>
    </header>
  );
}
