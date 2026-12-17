import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="text-6xl font-extrabold text-navy">۴۰۴</p>
      <h1 className="mt-4 text-xl font-bold text-navy-dark">صفحه مورد نظر یافت نشد</h1>
      <p className="mt-2 text-sm text-gray-500">ممکن است این صفحه حذف شده یا نشانی اشتباه باشد.</p>
      <Link
        href="/"
        className="mt-6 inline-block bg-navy text-white font-bold text-sm px-6 py-2.5 rounded-xl hover:bg-navy-light transition-colors"
      >
        بازگشت به صفحه اصلی
      </Link>
    </div>
  );
}
