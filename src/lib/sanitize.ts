import sanitizeHtml from 'sanitize-html';

/**
 * پاک‌سازی محتوای ویرایشگر (ضد XSS).
 * هم هنگام ذخیره و هم هنگام نمایش اعمال می‌شود (دفاع دولایه).
 * برچسب‌های مجاز مطابق نیاز ویرایشگر خبر: پاراگراف، تیتر، فهرست، نقل‌قول،
 * پیوند، تصویر درون‌متنی، ویدیو/صدای میزبان‌شده و iframe فقط از میزبان‌های مجاز.
 */
const allowedIframeHosts = [
  'www.youtube.com',
  'www.youtube-nocookie.com',
  'youtube.com',
  'www.aparat.com',
  'aparat.com',
];

export function sanitizeArticleHtml(dirty: string): string {
  return sanitizeHtml(dirty, {
    allowedTags: [
      'p', 'br', 'hr', 'blockquote', 'h2', 'h3', 'h4',
      'strong', 'em', 'u', 's',
      'ul', 'ol', 'li',
      'a', 'img', 'figure', 'figcaption',
      'video', 'audio', 'source',
      'iframe',
    ],
    allowedAttributes: {
      a: ['href', 'target', 'rel', 'title'],
      img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
      video: ['controls', 'preload', 'width', 'height', 'poster'],
      audio: ['controls', 'preload'],
      source: ['src', 'type'],
      iframe: ['src', 'width', 'height', 'allow', 'allowfullscreen', 'frameborder', 'title'],
      p: ['dir'],
      span: ['dir'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: { iframe: ['https'] },
    allowedIframeHostnames: allowedIframeHosts,
    transformTags: {
      a: (tagName, attribs) => ({
        tagName: 'a',
        attribs: {
          ...attribs,
          rel: 'noopener noreferrer nofollow',
          target: '_blank',
        },
      }),
      img: (tagName, attribs) => ({
        tagName: 'img',
        attribs: { ...attribs, loading: 'lazy' },
      }),
    },
    disallowedTagsMode: 'discard',
  });
}
