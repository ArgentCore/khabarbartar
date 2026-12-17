import Link from 'next/link';
import { toPersianDigits } from '@/lib/format';

/** صفحه‌بندی ساده با ارقام فارسی */
export default function Pagination({
  page,
  total,
  pageSize,
  basePath,
}: {
  page: number;
  total: number;
  pageSize: number;
  basePath: string;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) return null;

  const href = (p: number) => `${basePath}${basePath.includes('?') ? '&' : '?'}page=${p}`;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1,
  );

  return (
    <nav aria-label="صفحه‌بندی" className="flex items-center justify-center gap-1.5 mt-8">
      {page > 1 && (
        <Link href={href(page - 1)} className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm hover:bg-offwhite">
          قبلی
        </Link>
      )}
      {pages.map((p, i) => (
        <span key={p} className="flex items-center gap-1.5">
          {i > 0 && p - pages[i - 1] > 1 && <span className="text-gray-400 px-1">…</span>}
          {p === page ? (
            <span aria-current="page" className="px-3.5 py-1.5 rounded-lg bg-navy text-white text-sm font-bold">
              {toPersianDigits(p)}
            </span>
          ) : (
            <Link href={href(p)} className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm hover:bg-offwhite">
              {toPersianDigits(p)}
            </Link>
          )}
        </span>
      ))}
      {page < totalPages && (
        <Link href={href(page + 1)} className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm hover:bg-offwhite">
          بعدی
        </Link>
      )}
    </nav>
  );
}
