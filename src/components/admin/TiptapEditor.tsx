'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import { useEffect, useRef, useState } from 'react';
import MediaPicker from './MediaPicker';

/**
 * ویرایشگر متن خبر (Tiptap) — ابزار: پاراگراف، تیتر، بولد، فهرست، نقل‌قول،
 * پیوند، تصویر درون‌متنی از کتابخانه رسانه. خروجی HTML در input مخفی فرم.
 */
export default function TiptapEditor({
  name,
  defaultValue = '',
  placeholder = 'متن خبر را اینجا بنویسید…',
}: {
  name: string;
  defaultValue?: string;
  placeholder?: string;
}) {
  const [html, setHtml] = useState(defaultValue);
  const [pickerOpen, setPickerOpen] = useState(false);
  const hiddenRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] } }),
      Image.configure({ inline: false, allowBase64: false }),
      Placeholder.configure({ placeholder }),
    ],
    content: defaultValue || '',
    editorProps: {
      attributes: {
        dir: 'rtl',
        class: 'article-content min-h-64 outline-none p-4 bg-white focus:outline-none',
      },
    },
    onUpdate({ editor }) {
      const value = editor.isEmpty ? '' : editor.getHTML();
      setHtml(value);
      if (hiddenRef.current) hiddenRef.current.value = value;
    },
  });

  useEffect(() => {
    if (hiddenRef.current && !html && defaultValue) {
      hiddenRef.current.value = defaultValue;
    }
  }, [defaultValue, html]);

  if (!editor) return null;

  const btn =
    'px-2.5 py-1.5 rounded-md text-sm border border-gray-300 bg-white hover:bg-offwhite hover:border-navy transition-colors font-bold';
  const active = 'bg-navy text-white border-navy hover:bg-navy';

  return (
    <div className="rounded-xl border border-gray-300 overflow-hidden">
      {/* نوار ابزار */}
      <div className="flex flex-wrap items-center gap-1 p-2 bg-offwhite border-b border-gray-200">
        <button type="button" aria-label="بولد" title="بولد" onClick={() => editor.chain().focus().toggleBold().run()} className={`${btn} ${editor.isActive('bold') ? active : ''}`}>
          B
        </button>
        <button type="button" title="تیتر ۲" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} className={`${btn} ${editor.isActive('heading', { level: 2 }) ? active : ''}`}>
          H2
        </button>
        <button type="button" title="تیتر ۳" onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} className={`${btn} ${editor.isActive('heading', { level: 3 }) ? active : ''}`}>
          H3
        </button>
        <button type="button" title="فهرست نقطه‌ای" onClick={() => editor.chain().focus().toggleBulletList().run()} className={`${btn} ${editor.isActive('bulletList') ? active : ''}`}>
          • فهرست
        </button>
        <button type="button" title="فهرست شماره‌دار" onClick={() => editor.chain().focus().toggleOrderedList().run()} className={`${btn} ${editor.isActive('orderedList') ? active : ''}`}>
          ۱. فهرست
        </button>
        <button type="button" title="نقل‌قول" onClick={() => editor.chain().focus().toggleBlockquote().run()} className={`${btn} ${editor.isActive('blockquote') ? active : ''}`}>
          نقل‌قول
        </button>
        <button
          type="button"
          title="افزودن پیوند"
          onClick={() => {
            const url = window.prompt('نشانی پیوند (با https شروع شود):');
            if (url === null) return;
            if (url === '') {
              editor.chain().focus().unsetLink().run();
              return;
            }
            if (/^https?:\/\//.test(url)) {
              editor.chain().focus().setLink({ href: url }).run();
            }
          }}
          className={`${btn} ${editor.isActive('link') ? active : ''}`}
        >
          پیوند
        </button>
        <button type="button" title="تصویر از کتابخانه" onClick={() => setPickerOpen(true)} className={btn}>
          + تصویر
        </button>
        <button type="button" title="خط جداکننده" onClick={() => editor.chain().focus().setHorizontalRule().run()} className={btn}>
          ―
        </button>
        <button type="button" title="بازگردانی" onClick={() => editor.chain().focus().undo().run()} className={btn}>
          ↺
        </button>
        <button type="button" title="انجام دوباره" onClick={() => editor.chain().focus().redo().run()} className={btn}>
          ↻
        </button>
      </div>

      <EditorContent editor={editor} />

      <input ref={hiddenRef} type="hidden" name={name} value={html} />

      <MediaPicker
        kind="IMAGE"
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPickImage={(url) => {
          editor.chain().focus().setImage({ src: url }).run();
          setPickerOpen(false);
        }}
      />
    </div>
  );
}
