import 'server-only';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import bcrypt from '@node-rs/bcrypt';
import { prisma } from './db';

const SESSION_COOKIE = 'kb_session';
const SESSION_TTL_DAYS = 7;
const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 10 * 60 * 1000;

export type SessionAdmin = {
  id: string;
  username: string;
  role: 'SUPER_ADMIN' | 'ADMIN';
};

/* ---------- رمز عبور ---------- */

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, { cost: 12 });
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.verifySync(password, hash);
}

/* ---------- نشست ---------- */

function sha256(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

/** مقایسه زمان‌ثابت برای رازها (جلوگیری از حمله زمان‌سنجی) */
function safeEqual(a: string, b: string): boolean {
  const da = createHash('sha256').update(a).digest();
  const db = createHash('sha256').update(b).digest();
  return timingSafeEqual(da, db);
}

export async function createSession(
  adminId: string,
  ip?: string,
  userAgent?: string,
): Promise<void> {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  await prisma.session.create({
    data: {
      tokenHash: sha256(token),
      adminId,
      expiresAt,
      ip: ip ?? null,
      userAgent: userAgent ?? null,
    },
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_DAYS * 24 * 60 * 60,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { tokenHash: sha256(token) } });
  }
  jar.delete(SESSION_COOKIE);
}

/** ابطال همه نشست‌های یک مدیر به‌جز نشست فعلی (برای تغییر رمز) */
export async function revokeOtherSessions(adminId: string): Promise<void> {
  const jar = await cookies();
  const currentToken = jar.get(SESSION_COOKIE)?.value;
  await prisma.session.deleteMany({
    where: {
      adminId,
      ...(currentToken ? { tokenHash: { not: sha256(currentToken) } } : {}),
    },
  });
}

/** بررسی نشست فعلی؛ در صورت اعتبار، انقضای نزدیک را تمدید می‌کند. */
export async function getCurrentAdmin(): Promise<SessionAdmin | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: { admin: true },
  });
  if (!session) return null;
  if (!session.admin.isActive || session.expiresAt <= new Date()) {
    await prisma.session.deleteMany({ where: { id: session.id } });
    return null;
  }
  // تمدید لغزان: اگر کمتر از ۱۲ ساعت مانده، نشست تازه می‌شود
  const twelveHours = 12 * 60 * 60 * 1000;
  if (session.expiresAt.getTime() - Date.now() < twelveHours) {
    const newExpiry = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
    await prisma.session.update({
      where: { id: session.id },
      data: { expiresAt: newExpiry },
    });
    // در Server Component نوشتن کوکی مجاز نیست و خطا می‌دهد؛ تمدید در پایگاه داده انجام شده
    // و کوکی موجود تا انقضای جدید معتبر است. در Server Action / Route Handler کوکی هم تازه می‌شود.
    try {
      jar.set(SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: SESSION_TTL_DAYS * 24 * 60 * 60,
      });
    } catch {
      /* فراخوانی از Server Component */
    }
  }
  return { id: session.admin.id, username: session.admin.username, role: session.admin.role };
}

/** برای صفحات/اکشن‌های مدیریتی: بدون نشست معتبر، ریدایرکت به ورود. */
export async function requireAdmin(): Promise<SessionAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect('/admin/login');
  return admin;
}

/** فقط ابرمدیر؛ در غیر این صورت به داشبورد برمی‌گردد. */
export async function requireSuperAdmin(): Promise<SessionAdmin> {
  const admin = await requireAdmin();
  if (admin.role !== 'SUPER_ADMIN') redirect('/admin');
  return admin;
}

/* ---------- محدودسازی تلاش ورود ---------- */

const attempts = new Map<string, { count: number; resetAt: number }>();

export function checkLoginRate(key: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const rec = attempts.get(key);
  if (!rec || rec.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (rec.count >= LOGIN_MAX_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((rec.resetAt - now) / 1000) };
  }
  rec.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function clearLoginRate(key: string): void {
  attempts.delete(key);
}

/* ---------- راه‌اندازی اولیه ابرمدیر ---------- */

export async function needsSuperAdminSetup(): Promise<boolean> {
  const count = await prisma.adminUser.count({ where: { role: 'SUPER_ADMIN', isActive: true } });
  return count === 0;
}

export async function performSuperAdminSetup(
  secret: string,
  username: string,
  password: string,
): Promise<{ ok: boolean; error?: string }> {
  const expected = process.env.SETUP_SECRET;
  if (!expected || !safeEqual(secret, expected)) {
    return { ok: false, error: 'کد راه‌اندازی نامعتبر است.' };
  }
  if (!(await needsSuperAdminSetup())) {
    return { ok: false, error: 'راه‌اندازی قبلاً انجام شده است.' };
  }
  await prisma.adminUser.create({
    data: {
      username,
      passwordHash: hashPassword(password),
      role: 'SUPER_ADMIN',
    },
  });
  return { ok: true };
}

/* ---------- لاگ فعالیت ---------- */

export async function logActivity(
  adminId: string | null,
  action: string,
  detail?: string,
  ip?: string,
): Promise<void> {
  await prisma.activityLog.create({
    data: { adminId, action, detail: detail ?? null, ip: ip ?? null },
  });
}
