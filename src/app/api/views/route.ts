import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const runtime = 'nodejs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** ثبت یک بازدید برای خبر منتشرشده (فراخوانی از مرورگرِ بازدیدکننده) */
export async function POST(req: Request) {
  let id: unknown;
  try {
    const body: unknown = await req.json();
    id = (body as { id?: unknown } | null)?.id;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (typeof id !== 'string' || !UUID.test(id)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  await prisma.article.updateMany({
    where: { id, status: 'PUBLISHED', publishedAt: { lte: new Date(), not: null } },
    data: { views: { increment: 1 } },
  });
  return NextResponse.json({ ok: true });
}
