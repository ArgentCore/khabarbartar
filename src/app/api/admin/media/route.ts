import { NextResponse } from 'next/server';
import { getCurrentAdmin } from '@/lib/auth';
import { prisma } from '@/lib/db';

export const runtime = 'nodejs';

/** فهرست رسانه‌ها برای کتابخانه پنل مدیریت */
export async function GET(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: 'احراز هویت لازم است' }, { status: 401 });

  const url = new URL(req.url);
  const kind = url.searchParams.get('kind');
  const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
  const pageSize = 24;

  const where =
    kind === 'IMAGE' || kind === 'VIDEO' || kind === 'AUDIO'
      ? { kind: kind as 'IMAGE' | 'VIDEO' | 'AUDIO' }
      : {};
  const [items, total] = await Promise.all([
    prisma.mediaAsset.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: pageSize,
      skip: (page - 1) * pageSize,
      select: {
        id: true, kind: true, storageKey: true, mimeType: true, sizeBytes: true,
        width: true, height: true, altText: true, title: true, variants: true, createdAt: true,
      },
    }),
    prisma.mediaAsset.count({ where }),
  ]);

  return NextResponse.json({ items, total, page, pageSize });
}
