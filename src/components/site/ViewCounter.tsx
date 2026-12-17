'use client';

import { useEffect } from 'react';

/**
 * شمارش بازدید سمت مرورگر: فقط بارگذاری واقعی صفحه خبر را می‌شمارد
 * (نه prefetch لینک‌ها و نه رندرهای سرور) و در هر نشست هر خبر را یک‌بار می‌شمارد.
 */
export default function ViewCounter({ articleId }: { articleId: string }) {
  useEffect(() => {
    const key = `kb-viewed-${articleId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      /* بدون sessionStorage: بازدید ثبت می‌شود */
    }
    const body = JSON.stringify({ id: articleId });
    if (typeof navigator.sendBeacon === 'function') {
      navigator.sendBeacon('/api/views', body);
    } else {
      fetch('/api/views', { method: 'POST', body, keepalive: true }).catch(() => undefined);
    }
  }, [articleId]);

  return null;
}
