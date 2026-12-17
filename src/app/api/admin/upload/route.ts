import { NextResponse } from 'next/server';
import sharp from 'sharp';
import { getCurrentAdmin, logActivity } from '@/lib/auth';
import { storage, buildStorageKey } from '@/lib/storage';
import { prisma } from '@/lib/db';

export const runtime = 'nodejs';

const IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const VIDEO_MIMES = ['video/mp4', 'video/webm'];
const AUDIO_MIMES = ['audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/mp4', 'audio/webm', 'audio/m4a', 'audio/x-m4a'];

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
  'video/mp4': 'mp4', 'video/webm': 'webm',
  'audio/mpeg': 'mp3', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/mp4': 'm4a', 'audio/webm': 'weba', 'audio/m4a': 'm4a', 'audio/x-m4a': 'm4a',
};

function maxBytes(envName: string, fallbackMb: number): number {
  const n = Number(process.env[envName]);
  const mb = Number.isFinite(n) && n > 0 ? n : fallbackMb;
  return mb * 1024 * 1024;
}

/** امضای بایت‌های ابتدای فایل برای جلوگیری از آپلود مخرب با پسوند جعلی */
function hasValidSignature(buf: Buffer, mime: string): boolean {
  if (mime === 'video/mp4' && buf.length > 12) return buf.subarray(4, 8).toString('ascii') === 'ftyp';
  if (mime === 'video/webm' || mime === 'audio/webm') return buf.length > 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
  if (mime === 'audio/mpeg') return buf.length > 3 && (buf.subarray(0, 3).toString('ascii') === 'ID3' || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0));
  if (mime === 'audio/ogg') return buf.subarray(0, 4).toString('ascii') === 'OggS';
  if (mime === 'audio/wav') return buf.subarray(0, 4).toString('ascii') === 'RIFF';
  if (mime === 'audio/mp4' || mime === 'audio/m4a' || mime === 'audio/x-m4a') return buf.length > 8 && buf.subarray(4, 8).toString('ascii') === 'ftyp';
  return true; // تصاویر: sharp در مرحله بعد اعتبارسنجی می‌کند
}

export async function POST(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'احراز هویت لازم است' }, { status: 401 });
  }

  // بررسی مبدأ دقیق (ضد CSRF برای Route Handler)
  // مبدأهای مجاز: آدرس عمومی سایت، میزبان درخواست، و میزبان عمومیِ اعلام‌شده توسط پراکسی
  const origin = req.headers.get('origin');
  if (origin) {
    const allowed = new Set<string>();
    try {
      if (process.env.SITE_URL) allowed.add(new URL(process.env.SITE_URL).origin);
    } catch {
      /* SITE_URL نامعتبر */
    }
    allowed.add(new URL(req.url).origin);
    const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
    if (forwardedHost) {
      const proto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() || 'https';
      allowed.add(`${proto}://${forwardedHost}`);
    }
    if (!allowed.has(origin)) {
      return NextResponse.json({ error: 'مبدأ درخواست مجاز نیست' }, { status: 403 });
    }
  }

  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'فایلی ارسال نشده است' }, { status: 400 });
  }

  const mime = file.type || 'application/octet-stream';
  let kind: 'IMAGE' | 'VIDEO' | 'AUDIO';
  let capBytes: number;
  if (IMAGE_MIMES.includes(mime)) { kind = 'IMAGE'; capBytes = maxBytes('UPLOAD_MAX_IMAGE_MB', 10); }
  else if (VIDEO_MIMES.includes(mime)) { kind = 'VIDEO'; capBytes = maxBytes('UPLOAD_MAX_VIDEO_MB', 200); }
  else if (AUDIO_MIMES.includes(mime)) { kind = 'AUDIO'; capBytes = maxBytes('UPLOAD_MAX_AUDIO_MB', 50); }
  else {
    return NextResponse.json({ error: 'نوع فایل مجاز نیست (تصویر/ویدیو/صدا)' }, { status: 415 });
  }
  if (file.size > capBytes) {
    return NextResponse.json({ error: `حجم فایل بیش از سقف مجاز است (${Math.round(capBytes / 1048576)}MB)` }, { status: 413 });
  }

  const buf = Buffer.from(await file.arrayBuffer());
  if (!hasValidSignature(buf, mime)) {
    return NextResponse.json({ error: 'محتوای فایل با نوع اعلام‌شده مطابقت ندارد' }, { status: 415 });
  }

  try {
    const altText = String(form.get('alt') ?? '').slice(0, 200);
    const title = String(form.get('title') ?? file.name ?? '').slice(0, 120);
    const ext = EXT_BY_MIME[mime] ?? 'bin';

    if (kind === 'IMAGE' && mime !== 'image/gif') {
      // اعتبارسنجی واقعی + استخراج ابعاد
      const meta = await sharp(buf).metadata();
      const width = meta.width ?? null;
      const height = meta.height ?? null;

      const originalKey = buildStorageKey('image', ext);
      await storage.put(originalKey, buf);

      // نسخه‌های بهینه WebP (حفظ نسبت تصویر، بدون بزرگ‌نمایی)
      const variants: Record<string, string> = {};
      for (const [name, w] of [['thumb', 400], ['card', 800], ['large', 1600]] as const) {
        const variantBuf = await sharp(buf)
          .rotate()
          .resize({ width: w, withoutEnlargement: true })
          .webp({ quality: 82 })
          .toBuffer();
        const variantKey = buildStorageKey('image', 'webp');
        await storage.put(variantKey, variantBuf);
        variants[name] = variantKey;
      }

      const created = await prisma.mediaAsset.create({
        data: {
          kind: 'IMAGE',
          storageKey: originalKey,
          originalName: (file.name ?? '').slice(0, 200) || 'image',
          mimeType: mime,
          sizeBytes: buf.length,
          width,
          height,
          altText,
          title,
          variants,
          uploadedById: admin.id,
        },
      });
      await logActivity(admin.id, 'media.upload', `image ${created.id}`);
      return NextResponse.json({ id: created.id, url: `/media/${originalKey}`, kind, width, height });
    }

    // ویدیو / صدا / گیف: ذخیره مستقیم (بدون بازکدگذاری)
    const key = buildStorageKey(kind === 'IMAGE' ? 'image' : kind === 'VIDEO' ? 'video' : 'audio', ext);
    await storage.put(key, buf);
    const created = await prisma.mediaAsset.create({
      data: {
        kind,
        storageKey: key,
        originalName: (file.name ?? '').slice(0, 200) || 'file',
        mimeType: mime,
        sizeBytes: buf.length,
        altText,
        title,
        uploadedById: admin.id,
      },
    });
    await logActivity(admin.id, 'media.upload', `${kind.toLowerCase()} ${created.id}`);
    return NextResponse.json({ id: created.id, url: `/media/${key}`, kind });
  } catch (e) {
    const msg = e instanceof Error && /Input file|unsupported|Corrupt/i.test(e.message)
      ? 'فایل تصویر نامعتبر یا خراب است'
      : 'خطا در ذخیره‌سازی فایل';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
