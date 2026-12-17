import { NextResponse } from 'next/server';
import { getCurrentAdmin, logActivity } from '@/lib/auth';
import { storage } from '@/lib/storage';
import { prisma } from '@/lib/db';

export const runtime = 'nodejs';

/** حذف رسانه — فقط اگر به هیچ خبری وصل نباشد */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: 'احراز هویت لازم است' }, { status: 401 });

  const { id } = await params;
  const media = await prisma.mediaAsset.findUnique({
    where: { id },
    include: { _count: { select: { articleMedia: true, mainImages: true, videos: true, audios: true } } },
  });
  if (!media) return NextResponse.json({ error: 'رسانه یافت نشد' }, { status: 404 });

  const used = media._count.articleMedia + media._count.mainImages + media._count.videos + media._count.audios;
  if (used > 0) {
    return NextResponse.json({ error: 'این رسانه به یک یا چند خبر متصل است و قابل حذف نیست' }, { status: 409 });
  }

  const keysToDelete = [media.storageKey];
  const variants = (media.variants as Record<string, string> | null) ?? {};
  for (const v of Object.values(variants)) keysToDelete.push(v);

  await prisma.mediaAsset.delete({ where: { id } });
  for (const k of keysToDelete) {
    await storage.delete(k).catch(() => undefined);
  }
  await logActivity(admin.id, 'media.delete', id);
  return NextResponse.json({ ok: true });
}
