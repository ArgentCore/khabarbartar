'use client';

import { useCallback, useEffect, useState } from 'react';

type MediaItem = {
  id: string;
  kind: 'IMAGE' | 'VIDEO' | 'AUDIO';
  storageKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  altText: string;
  title: string;
  variants: Record<string, string> | null;
  createdAt: string;
};

const KIND_LABEL: Record<string, string> = { IMAGE: 'تصویر', VIDEO: 'ویدیو', AUDIO: 'صدا' };
const TABS = ['', 'IMAGE', 'VIDEO', 'AUDIO'] as const;

function fmtSize(bytes: number): string {
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** کتابخانه کامل رسانه در پنل: آپلود، فیلتر بر اساس نوع، مشاهده و حذف */
export default function MediaLibrary() {
  const [kind, setKind] = useState<(typeof TABS)[number]>('');
  const [items, setItems] = useState<MediaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/media${kind ? `?kind=${kind}` : ''}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'خطا');
      setItems(data.items ?? []);
      setTotal(data.total ?? 0);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطا');
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => {
    // بارگذاری در تیک بعدی تا setState همگام داخل افکت رخ ندهد
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  const upload = async (fileList: FileList | null) => {
    if (!fileList?.length) return;
    setUploading(true);
    setError('');
    setNotice('');
    let done = 0;
    try {
      for (const file of Array.from(fileList)) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('title', file.name);
        const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
        const data = await res.json();
        if (!res.ok) throw new Error(`${file.name}: ${data.error ?? 'خطا در آپلود'}`);
        done += 1;
      }
      setNotice(`${done} فایل با موفقیت آپلود شد.`);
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
    setNotice('رسانه حذف شد.');
    await load();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <h1 className="text-xl font-extrabold text-navy-dark">کتابخانه رسانه</h1>
        <label
          className={`ms-auto text-white text-sm font-bold px-4 py-2.5 rounded-xl transition-colors ${
            uploading ? 'bg-gray-400 cursor-wait' : 'bg-navy hover:bg-navy-light cursor-pointer'
          }`}
        >
          {uploading ? 'در حال آپلود…' : '+ آپلود فایل'}
          <input
            type="file"
            multiple
            className="hidden"
            accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,audio/mpeg,audio/ogg,audio/wav,audio/mp4"
            onChange={(e) => void upload(e.target.files)}
            disabled={uploading}
          />
        </label>
      </div>

      <div className="flex gap-2 mb-4">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setKind(t)}
            className={`text-sm rounded-xl px-3.5 py-2 border transition-colors ${
              kind === t ? 'bg-navy text-white border-navy font-bold' : 'bg-white border-gray-300 hover:border-navy'
            }`}
          >
            {t === '' ? 'همه' : KIND_LABEL[t]}
          </button>
        ))}
        <span className="ms-auto self-center text-xs text-gray-500">{total} فایل</span>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-brand-red/40 bg-brand-red/10 text-brand-red-dark text-sm p-3">
          {error}
        </p>
      )}
      {notice && (
        <p className="mb-4 rounded-xl border border-brand-green/40 bg-brand-green/10 text-brand-green-dark text-sm p-3">{notice}</p>
      )}

      {loading ? (
        <p className="text-center text-sm text-gray-500 py-12">در حال بارگذاری…</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 p-12 text-center text-sm text-gray-500">
          رسانه‌ای وجود ندارد. با دکمه «آپلود فایل» تصویر، ویدیو یا صدا اضافه کنید.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map((m) => {
            const v = m.variants ?? {};
            const thumb = m.kind === 'IMAGE' ? `/media/${v.thumb ?? m.storageKey}` : null;
            const view = m.kind === 'IMAGE' ? `/media/${v.large ?? m.storageKey}` : `/media/${m.storageKey}`;
            return (
              <div key={m.id} className="bg-white border border-gray-200 rounded-2xl overflow-hidden hover:border-navy transition-colors">
                {thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thumb} alt={m.altText || m.title || m.originalName} className="w-full aspect-video object-cover bg-gray-100" />
                ) : (
                  <div className="w-full aspect-video bg-navy/10 flex flex-col items-center justify-center gap-1 text-navy">
                    <span className="text-3xl">{m.kind === 'VIDEO' ? '▶' : '♪'}</span>
                    <span className="text-xs">{KIND_LABEL[m.kind]}</span>
                  </div>
                )}
                <div className="p-3">
                  <div className="text-xs font-bold text-gray-700 line-clamp-1" dir="ltr" title={m.originalName}>
                    {m.originalName}
                  </div>
                  <div className="text-[11px] text-gray-400 mt-1">
                    {KIND_LABEL[m.kind]} · {fmtSize(m.sizeBytes)}
                    {m.width ? ` · ${m.width}×${m.height}` : ''}
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <a href={view} target="_blank" rel="noopener noreferrer" className="text-[11px] text-navy-light hover:underline">
                      مشاهده ↗
                    </a>
                    <button type="button" onClick={() => void remove(m.id)} className="text-[11px] text-brand-red-dark hover:underline">
                      حذف
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
