'use client';

/** دکمه چاپ مقاله (تنها بخش تعاملی صفحه خبر) */
export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-navy border border-gray-300 rounded-lg px-3 py-1.5 hover:border-navy transition-colors"
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6 9V3h12v6M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v7H6v-7z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
      چاپ
    </button>
  );
}
