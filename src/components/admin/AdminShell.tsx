import Link from 'next/link';
import { logoutAction } from '@/app/admin/actions';
import type { SessionAdmin } from '@/lib/auth';

type NavItem = { href: string; label: string; icon: string };

/** آیتم‌های مشترک برای همه مدیران */
const BASE_NAV: NavItem[] = [
  { href: '/admin', label: 'داشبورد', icon: 'M4 13h6V4H4v9zm10 7h6v-9h-6v9zM4 20h6v-5H4v5zm10-9h6V4h-6v7z' },
  { href: '/admin/articles', label: 'اخبار', icon: 'M6 2h9l5 5v15H6V2zm8 1.5V8h4.5M8 12h8M8 16h8' },
  { href: '/admin/categories', label: 'دسته‌ها', icon: 'M4 6h16M4 12h16M4 18h10' },
  { href: '/admin/media', label: 'کتابخانه رسانه', icon: 'M4 5h16v14H4zM8 11l3 3 4-5 5 6' },
];

/** فقط ابرمدیر */
const SUPER_NAV: NavItem[] = [
  { href: '/admin/admins', label: 'مدیران', icon: 'M16 14a4 4 0 10-8 0M12 4a3 3 0 100 6 3 3 0 000-6zM4 21c0-3 4-4 8-4s8 1 8 4' },
  { href: '/admin/settings', label: 'تنظیمات سایت', icon: 'M12 8a4 4 0 100 8 4 4 0 000-8zm8 4l2 1-1 3-2.5-.5-2 2L16 21l-4-1-4 1-.5-3.5-2-2L3 16l-1-3 2-1-2-1 1-3 2.5.5 2-2L8 3l4 1 4-1 .5 3.5 2 2L21 9l1 3-2 1z' },
];

const ACCOUNT_NAV: NavItem = { href: '/admin/account', label: 'حساب کاربری', icon: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-5 8-5s8 1 8 5' };

const ROLE_LABEL: Record<string, string> = { SUPER_ADMIN: 'ابرمدیر', ADMIN: 'مدیر' };

/** پوسته پنل مدیریت: نوار کنار (آیتم‌ها بر اساس نقش) + نوار بالا */
export default function AdminShell({ admin, children }: { admin: SessionAdmin; children: React.ReactNode }) {
  const nav: NavItem[] =
    admin.role === 'SUPER_ADMIN' ? [...BASE_NAV, ...SUPER_NAV, ACCOUNT_NAV] : [...BASE_NAV, ACCOUNT_NAV];

  return (
    <div className="min-h-screen flex bg-offwhite">
      <aside className="w-56 shrink-0 bg-navy-dark text-white flex flex-col sticky top-0 h-screen">
        <div className="px-4 py-4 border-b border-white/10 flex items-center gap-2.5">
          <img src="/logo.jpg" alt="" width={36} height={36} className="h-9 w-9 rounded-lg" />
          <div className="leading-tight">
            <div className="font-extrabold text-sm">پنل مدیریت</div>
            <div className="text-[11px] text-white/60">خبر برتر</div>
          </div>
        </div>
        <nav className="flex-1 py-3 text-sm overflow-y-auto" aria-label="منوی مدیریت">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-navy-light transition-colors"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d={item.icon} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" />
              </svg>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="px-4 py-3 border-t border-white/10 text-xs text-white/70">
          <Link href="/" className="hover:text-white underline underline-offset-4" target="_blank" rel="noopener noreferrer">
            مشاهده سایت ↗
          </Link>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-gray-200 h-14 flex items-center px-5 gap-3 sticky top-0 z-10">
          <span className="font-bold text-sm text-navy-dark">پنل مدیریت خبر برتر</span>
          <span className="ms-auto text-xs text-gray-500">
            <span dir="ltr">{admin.username}</span> ·{' '}
            <span className={admin.role === 'SUPER_ADMIN' ? 'text-brand-red-dark font-bold' : 'text-navy font-bold'}>
              {ROLE_LABEL[admin.role]}
            </span>
          </span>
          <form action={logoutAction}>
            <button
              type="submit"
              className="text-xs border border-gray-300 rounded-lg px-3 py-1.5 hover:border-brand-red hover:text-brand-red-dark transition-colors"
            >
              خروج
            </button>
          </form>
        </header>
        <main className="p-5 flex-1">{children}</main>
      </div>
    </div>
  );
}
