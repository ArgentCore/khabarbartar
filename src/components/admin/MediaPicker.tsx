'use client';

import { useCallback, useEffect, useState } from 'react';

type MediaItem = {
  id: string;
  kind: 'IMAGE' | 'VIDEO' | 'AUDIO';
  storageKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  altText: string;
  title: string;
  variants: Record<string, string> | null;
  createdAt: string;
};

/**
 * انتخابگر/کتابخانه رسانه.
 * حالت انتخاب: کاربر فایل را از کتابخانه برمی‌گزیند (id به فرم ثبت می‌شود).
 * حالت درج: آدرس فایل انتخابی به ویرایشگر داده می‌شود (onPickImage).
 */
export default function MediaPicker({
  kind,
  open,
  onClose,
  value,
  onSelect,
  onPickImage,
}: {
  kind: 'IMAGE' | 'VIDEO' | 'AUDIO';
  open: boolean;
  onClose: () => void;
  /** (اختیاری) id رسانه انتخاب‌شده فعلی */
  value?: string | null;
  /** حالت انتخاب: فراخوانی با id رسانه */
  onSelect?: (id: string | null) => void;
  /** حالت درج در ویرایشگر: فراخوانی با آدرس عمومی فایل */
  onPickImage?: (url: string) => void;
}) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/media?kind=${kind}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'خطا در دریافت فهرست');
      setItems(data.items ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطا');
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => {
    if (!open) return;
    // بارگذاری در تیک بعدی تا setState همگام داخل افکت رخ ندهد
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [open, load]);

  const upload = async (fileList: FileList | null) => {
    if (!fileList?.length) return;
    setUploading(true);
    setError('');
    try {
      for (const file of Array.from(fileList)) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('title', file.name);
        const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? 'خطا در آپلود');
        if (onPickImage && data.kind === 'IMAGE') {
          onPickImage(data.url);
          return;
        }
      }
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطا در آپلود');
    } finally {
      setUploading(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm('این رسانه حذف شود؟')) return;
    const res = await fetch(`/api/admin/media/${id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? 'خطا در حذف');
      return;
    }
    await load();
  };

  const pick = (m: MediaItem) => {
    if (onPickImage && m.kind === 'IMAGE') {
      const v = m.variants ?? {};
      onPickImage(`/media/${v.large ?? v.card ?? m.storageKey}`);
    } else if (onSelect) {
      onSelect(m.id === value ? null : m.id);
    }
    onClose();
  };

  if (!open) return null;

  const thumbUrl = (m: MediaItem): string | null => {
    if (m.kind === 'IMAGE') {
      const v = m.variants ?? {};
      return `/media/${v.thumb ?? m.storageKey}`;
    }
    return null;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="کتابخانه رسانه">
      <div className="w-full max-w-3xl max-h-[85vh] bg-white rounded-2xl shadow-xl flex flex-col overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200">
          <h2 className="font-bold text-navy-dark">
            کتابخانه رسانه ({kind === 'IMAGE' ? 'تصاویر' : kind === 'VIDEO' ? 'ویدیوها' : 'صداها'})
          </h2>
          <label className="ms-auto cursor-pointer bg-navy text-white text-sm font-bold px-4 py-2 rounded-xl hover:bg-navy-light transition-colors">
            {uploading ? 'در حال آپلود…' : '+ آپلود فایل'}
            <input
              type="file"
              className="hidden"
              accept={kind === 'IMAGE' ? 'image/jpeg,image/png,image/webp,image/gif' : kind === 'VIDEO' ? 'video/mp4,video/webm' : 'audio/mpeg,audio/ogg,audio/wav,audio/mp4'}
              onChange={(e) => void upload(e.target.files)}
              disabled={uploading}
            />
          </label>
          <button type="button" onClick={onClose} aria-label="بستن" className="text-gray-400 hover:text-gray-700 text-xl px-1">
            ×
          </button>
        </div>

        {error && <p className="mx-4 mt-3 text-sm text-brand-red-dark bg-brand-red/10 border border-brand-red/30 rounded-lg p-2.5">{error}</p>}

        <div className="p-4 overflow-y-auto">
          {loading ? (
            <p className="text-center text-sm text-gray-500 py-8">در حال بارگذاری…</p>
          ) : items.length === 0 ? (
            <p className="text-center text-sm text-gray-500 py-8">هنوز رسانه‌ای وجود ندارد؛ با دکمه «آپلود فایل» اولین فایل را اضافه کنید.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {items.map((m) => {
                const url = thumbUrl(m);
                return (
                  <div key={m.id} className={`group relative rounded-xl border p-1.5 ${m.id === value ? 'border-navy ring-2 ring-navy/30' : 'border-gray-200'} hover:border-navy transition-colors`}>
                    <button type="button" onClick={() => pick(m)} className="block w-full" title="انتخاب">
                      {url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={url} alt={m.altText || m.title} className="w-full aspect-video object-cover rounded-lg bg-gray-100" />
                      ) : (
                        <div className="w-full aspect-video rounded-lg bg-navy/10 flex flex-col items-center justify-center gap-1 text-navy text-xs">
                          <span className="text-2xl">{m.kind === 'VIDEO' ? '▶' : '♪'}</span>
                          <span className="line-clamp-1 px-1">{m.originalName}</span>
                        </div>
                      )}
                    </button>
                    <div className="flex items-center justify-between mt-1 px-0.5">
                      <span className="text-[10px] text-gray-400 line-clamp-1" dir="ltr">{m.originalName}</span>
                      <button
                        type="button"
                        onClick={() => void remove(m.id)}
                        title="حذف"
                        className="text-[11px] text-gray-300 hover:text-brand-red-dark"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
