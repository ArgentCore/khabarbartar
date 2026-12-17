import { NextResponse } from 'next/server';
import { Readable } from 'node:stream';
import { prisma } from '@/lib/db';
import { storage } from '@/lib/storage';

export const runtime = 'nodejs';

const KEY_REGEX = /^[a-z0-9][a-z0-9/._-]*$/i;

function guessType(key: string): string {
  const ext = key.split('.').pop()?.toLowerCase() ?? '';
  const map: Record<string, string> = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
    mp4: 'video/mp4', webm: 'video/webm',
    mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4',
  };
  return map[ext] ?? 'application/octet-stream';
}

/**
 * سرو عمومی رسانه با پشتیبانی Range (HTTP 206) — لازم برای پخش و جهش در ویدیو/صدا.
 * فایل به‌صورت جریانی ارسال می‌شود تا ویدیوی بزرگ کل حافظه سرور را نگیرد.
 * کلیدها UUID و تغییرناپذیرند → کش دائمی.
 */
export async function GET(req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const storageKey = key.join('/');
  if (!KEY_REGEX.test(storageKey) || storageKey.includes('..')) {
    return new NextResponse('Bad Request', { status: 400 });
  }

  const media = await prisma.mediaAsset.findUnique({
    where: { storageKey },
    select: { mimeType: true },
  });

  let total: number;
  try {
    total = await storage.size(storageKey);
  } catch {
    return new NextResponse('Not Found', { status: 404 });
  }
  if (total === 0) return new NextResponse('Not Found', { status: 404 });

  const contentType = media?.mimeType ?? guessType(storageKey);
  const range = req.headers.get('range');

  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (m) {
      let start = m[1] === '' ? 0 : Number(m[1]);
      let end = m[2] === '' ? total - 1 : Math.min(Number(m[2]), total - 1);
      if (m[1] === '' && m[2] !== '') {
        // پسوند «آخرین N بایت»
        start = Math.max(0, total - Number(m[2]));
        end = total - 1;
      }
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
        return new NextResponse('Range Not Satisfiable', {
          status: 416,
          headers: { 'Content-Range': `bytes */${total}` },
        });
      }
      const body = Readable.toWeb(storage.stream(storageKey, start, end)) as ReadableStream<Uint8Array>;
      return new NextResponse(body, {
        status: 206,
        headers: {
          'Content-Type': contentType,
          'Content-Range': `bytes ${start}-${end}/${total}`,
          'Content-Length': String(end - start + 1),
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      });
    }
  }

  const body = Readable.toWeb(storage.stream(storageKey)) as ReadableStream<Uint8Array>;
  return new NextResponse(body, {
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(total),
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
