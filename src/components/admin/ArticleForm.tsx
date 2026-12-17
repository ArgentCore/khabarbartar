'use client';

import { useActionState, useState } from 'react';
import { saveArticleAction, type ActionState } from '@/app/admin/actions';
import TiptapEditor from './TiptapEditor';
import MediaPicker from './MediaPicker';
import ConfirmButton from './ConfirmButton';

type Category = { id: string; name: string };

export type ArticleFormInitial = {
  id?: string;
  title?: string;
  slug?: string;
  summary?: string;
  content?: string;
  categoryId?: string;
  newsType?: string;
  sourceName?: string | null;
  sourceUrl?: string | null;
  publishedAt?: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
  tags?: string;
  showInTicker?: boolean;
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  mainImageId?: string | null;
  videoId?: string | null;
  audioId?: string | null;
};

const NEWS_TYPES = [
  { value: 'ORIGINAL', label: 'خبر دست اول' },
  { value: 'REPOST', label: 'بازنشر' },
  { value: 'ANALYSIS', label: 'تحلیل' },
  { value: 'REPORT', label: 'گزارش' },
];

const STATUS_LABEL: Record<string, string> = { DRAFT: 'پیش‌نویس', PUBLISHED: 'منتشرشده', ARCHIVED: 'آرشیو' };
const STATUS_STYLE: Record<string, string> = {
  DRAFT: 'bg-amber-100 text-amber-800 border-amber-300',
  PUBLISHED: 'bg-brand-green/10 text-brand-green-dark border-brand-green/40',
  ARCHIVED: 'bg-gray-100 text-gray-500 border-gray-300',
};

const inputCls =
  'w-full h-11 rounded-xl border border-gray-300 px-3 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20';
const labelCls = 'block text-sm font-bold text-gray-700 mb-1.5';

export default function ArticleForm({
  categories,
  initial = {},
}: {
  categories: Category[];
  initial?: ArticleFormInitial;
}) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(saveArticleAction, {});
  const [mainImageId, setMainImageId] = useState(initial.mainImageId ?? null);
  const [videoId, setVideoId] = useState(initial.videoId ?? null);
  const [audioId, setAudioId] = useState(initial.audioId ?? null);
  const [pickerTarget, setPickerTarget] = useState<'main' | 'video' | 'audio' | null>(null);
  const [title, setTitle] = useState(initial.title ?? '');

  const isNew = !initial.id;
  const status = initial.status ?? 'DRAFT';

  return (
    <form action={formAction} className="space-y-5 max-w-4xl">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="mainImageId" value={mainImageId ?? ''} />
      <input type="hidden" name="videoId" value={videoId ?? ''} />
      <input type="hidden" name="audioId" value={audioId ?? ''} />

      {!isNew && (
        <div className="flex items-center gap-3">
          <span className={`text-xs font-bold border rounded-lg px-3 py-1.5 ${STATUS_STYLE[status]}`}>
            وضعیت فعلی: {STATUS_LABEL[status]}
          </span>
        </div>
      )}

      {state.error && (
        <p role="alert" className="rounded-xl border border-brand-red/40 bg-brand-red/10 text-brand-red-dark text-sm p-3">
          {state.error}
        </p>
      )}

      <div>
        <label htmlFor="title" className={labelCls}>عنوان خبر *</label>
        <input id="title" name="title" required value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="slug" className={labelCls}>نشانی URL (لاتین، با خط تیره) *</label>
          <input id="slug" name="slug" required dir="ltr" defaultValue={initial.slug} className={`${inputCls} text-start`} placeholder="khabar-abc123" />
          <p className="mt-1 text-[11px] text-gray-500">آدرس نهایی خبر: /news/نشانی — باید یکتا باشد</p>
        </div>
        <div>
          <label htmlFor="categoryId" className={labelCls}>دسته *</label>
          <select id="categoryId" name="categoryId" required defaultValue={initial.categoryId} className={inputCls}>
            <option value="">انتخاب کنید…</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="summary" className={labelCls}>خلاصه / لید خبر * (نمایش در کارت‌ها و صفحه اصلی)</label>
        <textarea id="summary" name="summary" required rows={2} defaultValue={initial.summary} className={`${inputCls} h-auto py-2.5 leading-7`} />
      </div>

      <div>
        <span className={labelCls}>متن کامل خبر *</span>
        <TiptapEditor name="content" defaultValue={initial.content ?? ''} />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="newsType" className={labelCls}>نوع</label>
          <select id="newsType" name="newsType" defaultValue={initial.newsType ?? 'ORIGINAL'} className={inputCls}>
            {NEWS_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="publishedAt" className={labelCls}>تاریخ و ساعت انتشار (اختیاری)</label>
          <input id="publishedAt" name="publishedAt" type="datetime-local" dir="ltr" defaultValue={initial.publishedAt} className={`${inputCls} text-start`} />
          <p className="mt-1 text-[11px] text-gray-500">خالی = هنگام انتشار، زمان فعلی ثبت می‌شود</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="sourceName" className={labelCls}>نام منبع (اختیاری)</label>
          <input id="sourceName" name="sourceName" defaultValue={initial.sourceName ?? ''} className={inputCls} />
        </div>
        <div>
          <label htmlFor="sourceUrl" className={labelCls}>لینک منبع (اختیاری)</label>
          <input id="sourceUrl" name="sourceUrl" type="url" dir="ltr" defaultValue={initial.sourceUrl ?? ''} className={`${inputCls} text-start`} placeholder="https://…" />
        </div>
      </div>

      {/* رسانه‌های پیوست */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 space-y-3">
        <h3 className="font-bold text-sm text-navy-dark">رسانه‌های پیوست</h3>
        <div className="grid sm:grid-cols-3 gap-3">
          {[
            { key: 'main' as const, label: 'تصویر شاخص', id: mainImageId, set: setMainImageId, kind: 'IMAGE' as const },
            { key: 'video' as const, label: 'ویدیو', id: videoId, set: setVideoId, kind: 'VIDEO' as const },
            { key: 'audio' as const, label: 'صدا', id: audioId, set: setAudioId, kind: 'AUDIO' as const },
          ].map((f) => (
            <div key={f.key} className="border border-gray-200 rounded-xl p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-gray-700">{f.label}</span>
                {f.id && (
                  <button type="button" onClick={() => f.set(null)} className="text-xs text-brand-red-dark hover:underline">
                    برداشتن
                  </button>
                )}
              </div>
              {f.id ? (
                <p className="text-xs text-brand-green-dark font-bold">✓ انتخاب شده</p>
              ) : (
                <p className="text-xs text-gray-400">انتخاب نشده</p>
              )}
              <button
                type="button"
                onClick={() => setPickerTarget(f.key)}
                className="mt-2 w-full text-xs border border-gray-300 rounded-lg py-2 hover:border-navy hover:text-navy transition-colors"
              >
                {f.id ? 'تغییر' : 'انتخاب / آپلود'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="tags" className={labelCls}>برچسب‌ها (با ویرگول جدا کنید)</label>
          <input id="tags" name="tags" defaultValue={initial.tags} className={inputCls} placeholder="مجلس، بودجه، ارز" />
        </div>
        <div className="flex items-end pb-3">
          <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
            <input type="checkbox" name="showInTicker" defaultChecked={initial.showInTicker ?? true} className="h-4 w-4 accent-[#002359]" />
            نمایش در نوار خبر فوری
          </label>
        </div>
      </div>

      <details className="rounded-xl border border-gray-200 bg-white">
        <summary className="cursor-pointer select-none px-4 py-3 text-sm font-bold text-gray-700">تنظیمات SEO</summary>
        <div className="px-4 pb-4 space-y-4">
          <div>
            <label htmlFor="seoTitle" className={labelCls}>عنوان SEO (خالی = عنوان خبر)</label>
            <input id="seoTitle" name="seoTitle" defaultValue={initial.seoTitle ?? ''} className={inputCls} />
          </div>
          <div>
            <label htmlFor="seoDescription" className={labelCls}>توضیح SEO (خالی = خلاصه خبر)</label>
            <textarea id="seoDescription" name="seoDescription" rows={2} defaultValue={initial.seoDescription ?? ''} className={`${inputCls} h-auto py-2.5 leading-7`} />
          </div>
        </div>
      </details>

      {/* دکمه‌ها */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-200">
        <button
          type="submit"
          name="intent"
          value="draft"
          disabled={pending}
          className="h-11 px-6 rounded-xl bg-navy text-white font-bold text-sm hover:bg-navy-light transition-colors disabled:opacity-50"
        >
          {pending ? 'در حال ذخیره…' : isNew ? 'ذخیره پیش‌نویس' : status === 'PUBLISHED' ? 'ذخیره تغییرات' : 'ذخیره پیش‌نویس'}
        </button>
        {status !== 'PUBLISHED' && (
          <ConfirmButton
            name="intent"
            value="publish"
            disabled={pending}
            message="انتشار این خبر را تأیید می‌کنید؟ پس از انتشار، در سایت عمومی نمایش داده می‌شود."
            className="h-11 px-6 rounded-xl bg-brand-green text-white font-bold text-sm hover:bg-brand-green-dark transition-colors disabled:opacity-50"
          >
            تأیید و انتشار
          </ConfirmButton>
        )}
        {status === 'PUBLISHED' && !isNew && (
          <>
            <button
              type="submit"
              name="intent"
              value="publish"
              disabled={pending}
              className="h-11 px-6 rounded-xl bg-brand-green text-white font-bold text-sm hover:bg-brand-green-dark transition-colors disabled:opacity-50"
            >
              ذخیره و حفظ انتشار
            </button>
            <button
              type="submit"
              name="intent"
              value="unpublish"
              disabled={pending}
              className="h-11 px-5 rounded-xl border border-amber-400 text-amber-700 font-bold text-sm hover:bg-amber-50 transition-colors"
            >
              لغو انتشار
            </button>
          </>
        )}
        {!isNew && status !== 'ARCHIVED' && (
          <ConfirmButton
            name="intent"
            value="archive"
            disabled={pending}
            message="این خبر به آرشیو برود؟ از صفحه عمومی حذف می‌شود اما حفظ خواهد شد."
            className="h-11 px-5 rounded-xl border border-gray-400 text-gray-600 font-bold text-sm hover:bg-gray-50 disabled:opacity-50"
          >
            آرشیو
          </ConfirmButton>
        )}
      </div>

      {/* کتابخانه‌های انتخاب رسانه پیوست */}
      <MediaPicker
        kind="IMAGE"
        open={pickerTarget === 'main'}
        onClose={() => setPickerTarget(null)}
        value={mainImageId}
        onSelect={(id) => {
          setMainImageId(id);
          setPickerTarget(null);
        }}
      />
      <MediaPicker
        kind="VIDEO"
        open={pickerTarget === 'video'}
        onClose={() => setPickerTarget(null)}
        value={videoId}
        onSelect={(id) => {
          setVideoId(id);
          setPickerTarget(null);
        }}
      />
      <MediaPicker
        kind="AUDIO"
        open={pickerTarget === 'audio'}
        onClose={() => setPickerTarget(null)}
        value={audioId}
        onSelect={(id) => {
          setAudioId(id);
          setPickerTarget(null);
        }}
      />
    </form>
  );
}
