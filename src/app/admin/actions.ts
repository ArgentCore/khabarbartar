'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { prisma } from '@/lib/db';
import {
  checkLoginRate,
  clearLoginRate,
  createSession,
  destroySession,
  getCurrentAdmin,
  hashPassword,
  logActivity,
  needsSuperAdminSetup,
  performSuperAdminSetup,
  requireAdmin,
  requireSuperAdmin,
  revokeOtherSessions,
  verifyPassword,
} from '@/lib/auth';
import { articleSchema, adminSchema, categorySchema, passwordChangeSchema, settingsSchema, setupSchema } from '@/lib/validation';
import { sanitizeArticleHtml } from '@/lib/sanitize';
import { normalizeFa } from '@/lib/queries';
import { saveSettings } from '@/lib/settings';

export type ActionState = { error?: string; ok?: string };

/* ─────────── ورود / خروج / راه‌اندازی ─────────── */

export async function loginAction(formData: FormData): Promise<void> {
  const username = String(formData.get('username') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  const hdrs = await headers();
  const ip = hdrs.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';

  const rate = checkLoginRate(`${ip}|${username}`);
  if (!rate.allowed) {
    redirect(`/admin/login?error=${encodeURIComponent(`تلاش بیش از حد؛ ${rate.retryAfterSec} ثانیه دیگر دوباره امتحان کنید`)}`);
  }

  const admin = await prisma.adminUser.findUnique({ where: { username } });
  const ok = admin && admin.isActive && verifyPassword(password, admin.passwordHash);
  if (!ok) {
    await logActivity(admin?.id ?? null, 'login.failed', username, ip);
    redirect(`/admin/login?error=${encodeURIComponent('نام کاربری یا رمز عبور نادرست است')}`);
  }

  clearLoginRate(`${ip}|${username}`);
  await prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
  await createSession(admin.id, ip, hdrs.get('user-agent') ?? undefined);
  await logActivity(admin.id, 'login.success', undefined, ip);
  redirect('/admin');
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect('/admin/login');
}

export async function setupAction(formData: FormData): Promise<void> {
  if (!(await needsSuperAdminSetup())) redirect('/admin/login');

  const parsed = setupSchema.safeParse({
    secret: String(formData.get('secret') ?? ''),
    username: String(formData.get('username') ?? ''),
    password: String(formData.get('password') ?? ''),
  });
  if (!parsed.success) {
    redirect(`/admin/setup?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? 'ورودی نامعتبر')}`);
  }
  const result = await performSuperAdminSetup(parsed.data.secret, parsed.data.username, parsed.data.password);
  if (!result.ok) {
    redirect(`/admin/setup?error=${encodeURIComponent(result.error ?? 'خطا در راه‌اندازی')}`);
  }

  const created = await prisma.adminUser.findUniqueOrThrow({ where: { username: parsed.data.username } });
  await createSession(created.id);
  await logActivity(created.id, 'setup.super_admin');
  redirect('/admin');
}

/* ─────────── مدیریت خبرها ─────────── */

async function ensureTags(names: string[]): Promise<string[]> {
  const tagIds: string[] = [];
  for (const raw of names) {
    const name = raw.trim();
    if (!name || name.length > 40) continue;
    const slug = normalizeFa(name).replace(/\s+/g, '-').slice(0, 50) || `t-${Date.now()}`;
    let tag = await prisma.tag.findUnique({ where: { slug } });
    if (!tag) {
      tag = await prisma.tag.create({ data: { slug, name } }).catch(async () => {
        // تداخل نشانی: پسوند یکتا
        const fallback = `${slug}-${Math.random().toString(36).slice(2, 7)}`;
        return prisma.tag.create({ data: { slug: fallback, name } });
      });
    }
    tagIds.push(tag.id);
  }
  return tagIds;
}

/** استخراج کلیدهای /media/... از محتوا و همگام‌سازی جدول ArticleMedia */
async function syncInlineMedia(articleId: string, html: string): Promise<void> {
  const keys = Array.from(
    new Set(Array.from(html.matchAll(/\/media\/([a-z0-9][a-z0-9/._-]*)/gi)).map((m) => m[1])),
  );
  const ids = new Set<string>();
  if (keys.length > 0) {
    const direct = await prisma.mediaAsset.findMany({
      where: { storageKey: { in: keys } },
      select: { id: true },
    });
    // نسخه‌های بهینه‌شده (thumb/card/large) با کلید خودشان درج می‌شوند
    const viaVariants = await prisma.mediaAsset.findMany({
      where: {
        OR: ['thumb', 'card', 'large'].flatMap((variant) =>
          keys.map((k) => ({ variants: { path: [variant], equals: k } })),
        ),
      },
      select: { id: true },
    });
    for (const m of direct) ids.add(m.id);
    for (const m of viaVariants) ids.add(m.id);
  }
  const existing = await prisma.articleMedia.findMany({ where: { articleId }, select: { mediaId: true } });
  const existingIds = new Set(existing.map((e) => e.mediaId));
  for (const id of ids) {
    if (!existingIds.has(id)) {
      await prisma.articleMedia.create({ data: { articleId, mediaId: id } });
    }
  }
  for (const id of existingIds) {
    if (!ids.has(id)) {
      await prisma.articleMedia.deleteMany({ where: { articleId, mediaId: id } });
    }
  }
}

export async function saveArticleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();

  const intent = String(formData.get('intent') ?? 'draft');
  const id = String(formData.get('id') ?? '');

  const raw = {
    title: String(formData.get('title') ?? ''),
    slug: String(formData.get('slug') ?? '').trim().toLowerCase(),
    summary: String(formData.get('summary') ?? ''),
    content: String(formData.get('content') ?? ''),
    categoryId: String(formData.get('categoryId') ?? ''),
    newsType: String(formData.get('newsType') ?? 'ORIGINAL'),
    sourceName: String(formData.get('sourceName') ?? ''),
    sourceUrl: String(formData.get('sourceUrl') ?? ''),
    publishedAt: String(formData.get('publishedAt') ?? ''),
    seoTitle: String(formData.get('seoTitle') ?? ''),
    seoDescription: String(formData.get('seoDescription') ?? ''),
    tags: String(formData.get('tags') ?? ''),
    showInTicker: formData.get('showInTicker') === 'on' ? 'on' : '',
    mainImageId: String(formData.get('mainImageId') ?? ''),
    videoId: String(formData.get('videoId') ?? ''),
    audioId: String(formData.get('audioId') ?? ''),
  };

  const parsed = articleSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'ورودی نامعتبر است' };
  }
  const data = parsed.data;

  // نشانی تکراری؟
  const clash = await prisma.article.findUnique({ where: { slug: data.slug }, select: { id: true } });
  if (clash && clash.id !== id) {
    return { error: 'این نشانی قبلاً استفاده شده است؛ نشانی دیگری بنویسید.' };
  }

  const cleanContent = sanitizeArticleHtml(data.content);
  const tagIds = await ensureTags(data.tags.split(/[,،]/));

  const parsedDate = data.publishedAt ? new Date(data.publishedAt) : null;

  // محاسبه وضعیت و تاریخ انتشار
  const existing = id ? await prisma.article.findUnique({ where: { id } }) : null;
  let status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  let publishedAt: Date | null;
  if (intent === 'publish') {
    status = 'PUBLISHED';
    // اگر مدیر در فرم تاریخ نوشته، همان ملاک است (ویرایش زمان‌بندی ممکن شود)؛
    // وگرنه تاریخ موجود حفظ می‌شود و برای خبر جدید «الان» ثبت می‌شود.
    publishedAt =
      parsedDate && !Number.isNaN(parsedDate.getTime())
        ? parsedDate
        : (existing?.publishedAt ?? new Date());
  } else if (intent === 'archive') {
    status = 'ARCHIVED';
    publishedAt = existing?.publishedAt ?? null;
  } else if (intent === 'unpublish') {
    // تاریخ انتشار اصلی حفظ می‌شود تا در انتشار مجدد، تاریخ اولیه از دست نرود
    status = 'DRAFT';
    publishedAt = existing?.publishedAt ?? null;
  } else {
    // draft / update: وضعیت فعلی حفظ می‌شود
    status = existing?.status ?? 'DRAFT';
    publishedAt =
      existing?.publishedAt ?? (parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null);
  }

  const base = {
    title: data.title,
    slug: data.slug,
    summary: data.summary,
    content: cleanContent,
    status,
    newsType: data.newsType,
    sourceName: data.sourceName || null,
    sourceUrl: data.sourceUrl || null,
    publishedAt,
    showInTicker: data.showInTicker,
    seoTitle: data.seoTitle || null,
    seoDescription: data.seoDescription || null,
    categoryId: data.categoryId,
    mainImageId: data.mainImageId,
    videoId: data.videoId,
    audioId: data.audioId,
  };

  let articleId: string;
  if (existing) {
    await prisma.article.update({ where: { id }, data: base });
    articleId = id;
    // ثبت نسخه برای تاریخچه اصلاحات
    await prisma.articleRevision.create({
      data: { articleId: id, title: data.title, summary: data.summary, content: cleanContent, editorId: admin.id },
    });
  } else {
    const created = await prisma.article.create({
      data: { ...base, authorId: admin.id },
      select: { id: true },
    });
    articleId = created.id;
  }

  // برچسب‌ها
  await prisma.articleTag.deleteMany({ where: { articleId } });
  for (const tagId of tagIds) {
    await prisma.articleTag.create({ data: { articleId, tagId } });
  }

  // ردیابی رسانه‌های درون‌متنی (تصاویر ویرایشگر) برای جلوگیری از حذف در حال استفاده
  await syncInlineMedia(articleId, cleanContent);

  await logActivity(admin.id, existing ? 'article.update' : 'article.create', `${articleId} (${status})`);

  revalidatePath('/', 'layout');
  redirect(intent === 'publish' ? '/admin/articles?msg=published' : '/admin/articles?msg=saved');
}

export async function deleteArticleAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  await prisma.article.delete({ where: { id } });
  await logActivity(admin.id, 'article.delete', id);
  revalidatePath('/', 'layout');
  redirect('/admin/articles?msg=deleted');
}

/** تغییر سریع وضعیت از فهرست اخبار (انتشار/لغو انتشار/آرشیو) */
export async function setArticleStatusAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const status = String(formData.get('status') ?? '') as 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
  if (!['PUBLISHED', 'DRAFT', 'ARCHIVED'].includes(status)) {
    redirect('/admin/articles?error=' + encodeURIComponent('وضعیت نامعتبر'));
  }
  const article = await prisma.article.findUnique({ where: { id } });
  if (!article) redirect('/admin/articles?error=' + encodeURIComponent('خبر یافت نشد'));
  const publishedAt =
    status === 'PUBLISHED' ? (article.publishedAt ?? new Date()) : article.publishedAt;
  await prisma.article.update({ where: { id }, data: { status, publishedAt } });
  await logActivity(admin.id, 'article.status', `${id} → ${status}`);
  revalidatePath('/', 'layout');
  redirect('/admin/articles?msg=updated');
}

/* ─────────── دسته‌ها ─────────── */

export async function createCategoryAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const parsed = categorySchema.safeParse({
    name: String(formData.get('name') ?? ''),
    slug: String(formData.get('slug') ?? '').trim().toLowerCase(),
    order: String(formData.get('order') ?? '0'),
    isActive: formData.get('isActive') === 'on' ? 'on' : '',
  });
  if (!parsed.success) {
    redirect(`/admin/categories?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? 'ورودی نامعتبر')}`);
  }
  const clash = await prisma.category.findUnique({ where: { slug: parsed.data.slug } });
  if (clash) redirect(`/admin/categories?error=${encodeURIComponent('نشانی دسته تکراری است')}`);
  await prisma.category.create({ data: parsed.data });
  await logActivity(admin.id, 'category.create', parsed.data.slug);
  revalidatePath('/', 'layout');
  redirect('/admin/categories?msg=created');
}

export async function updateCategoryAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const parsed = categorySchema.safeParse({
    name: String(formData.get('name') ?? ''),
    slug: String(formData.get('slug') ?? '').trim().toLowerCase(),
    order: String(formData.get('order') ?? '0'),
    isActive: formData.get('isActive') === 'on' ? 'on' : '',
  });
  if (!parsed.success) {
    redirect(`/admin/categories?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? 'ورودی نامعتبر')}`);
  }
  const clash = await prisma.category.findUnique({ where: { slug: parsed.data.slug } });
  if (clash && clash.id !== id) redirect(`/admin/categories?error=${encodeURIComponent('نشانی دسته تکراری است')}`);
  await prisma.category.update({ where: { id }, data: parsed.data });
  await logActivity(admin.id, 'category.update', parsed.data.slug);
  revalidatePath('/', 'layout');
  redirect('/admin/categories?msg=updated');
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const count = await prisma.article.count({ where: { categoryId: id } });
  if (count > 0) {
    redirect(`/admin/categories?error=${encodeURIComponent(`${count} خبر در این دسته است؛ ابتدا آن‌ها را منتقل کنید`)}`);
  }
  await prisma.category.delete({ where: { id } });
  await logActivity(admin.id, 'category.delete', id);
  revalidatePath('/', 'layout');
  redirect('/admin/categories?msg=deleted');
}

/* ─────────── مدیران (فقط ابرمدیر) ─────────── */

export async function createAdminAction(formData: FormData): Promise<void> {
  const superAdmin = await requireSuperAdmin();
  const parsed = adminSchema.safeParse({
    username: String(formData.get('username') ?? '').trim(),
    password: String(formData.get('password') ?? ''),
    role: String(formData.get('role') ?? 'ADMIN'),
  });
  if (!parsed.success) {
    redirect(`/admin/admins?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? 'ورودی نامعتبر')}`);
  }
  const clash = await prisma.adminUser.findUnique({ where: { username: parsed.data.username } });
  if (clash) redirect(`/admin/admins?error=${encodeURIComponent('نام کاربری تکراری است')}`);
  await prisma.adminUser.create({
    data: {
      username: parsed.data.username,
      passwordHash: hashPassword(parsed.data.password),
      role: parsed.data.role,
    },
  });
  await logActivity(superAdmin.id, 'admin.create', parsed.data.username);
  redirect('/admin/admins?msg=created');
}

export async function toggleAdminAction(formData: FormData): Promise<void> {
  const superAdmin = await requireSuperAdmin();
  const id = String(formData.get('id') ?? '');
  const target = await prisma.adminUser.findUnique({ where: { id } });
  if (!target) redirect('/admin/admins?error=' + encodeURIComponent('مدیر یافت نشد'));
  if (target.id === superAdmin.id) {
    redirect('/admin/admins?error=' + encodeURIComponent('نمی‌توانید حساب خودتان را غیرفعال کنید'));
  }
  if (target.role === 'SUPER_ADMIN' && target.isActive) {
    const activeSupers = await prisma.adminUser.count({ where: { role: 'SUPER_ADMIN', isActive: true } });
    if (activeSupers <= 1) {
      redirect('/admin/admins?error=' + encodeURIComponent('حداقل یک ابرمدیر فعال باید باقی بماند'));
    }
  }
  await prisma.adminUser.update({ where: { id }, data: { isActive: !target.isActive } });
  if (target.isActive) {
    // ابطال نشست‌های مدیر غیرفعال‌شده
    await prisma.session.deleteMany({ where: { adminId: id } });
  }
  await logActivity(superAdmin.id, target.isActive ? 'admin.disable' : 'admin.enable', target.username);
  redirect('/admin/admins?msg=updated');
}

export async function resetPasswordAction(formData: FormData): Promise<void> {
  const superAdmin = await requireSuperAdmin();
  const id = String(formData.get('id') ?? '');
  const parsed = passwordChangeSchema.safeParse({ password: String(formData.get('password') ?? '') });
  if (!parsed.success) {
    redirect(`/admin/admins?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? 'رمز نامعتبر')}`);
  }
  await prisma.adminUser.update({ where: { id }, data: { passwordHash: hashPassword(parsed.data.password) } });
  await prisma.session.deleteMany({ where: { adminId: id } });
  await logActivity(superAdmin.id, 'admin.reset_password', id);
  redirect('/admin/admins?msg=updated');
}

export async function changeRoleAction(formData: FormData): Promise<void> {
  const superAdmin = await requireSuperAdmin();
  const id = String(formData.get('id') ?? '');
  const role = String(formData.get('role') ?? 'ADMIN') as 'SUPER_ADMIN' | 'ADMIN';
  const target = await prisma.adminUser.findUnique({ where: { id } });
  if (!target) redirect('/admin/admins?error=' + encodeURIComponent('مدیر یافت نشد'));
  if (target.role === 'SUPER_ADMIN' && role !== 'SUPER_ADMIN') {
    const activeSupers = await prisma.adminUser.count({ where: { role: 'SUPER_ADMIN', isActive: true } });
    if (activeSupers <= 1) {
      redirect('/admin/admins?error=' + encodeURIComponent('حداقل یک ابرمدیر فعال باید باقی بماند'));
    }
  }
  await prisma.adminUser.update({ where: { id }, data: { role } });
  await logActivity(superAdmin.id, 'admin.change_role', `${target.username} → ${role}`);
  redirect('/admin/admins?msg=updated');
}

export async function deleteAdminAction(formData: FormData): Promise<void> {
  const superAdmin = await requireSuperAdmin();
  const id = String(formData.get('id') ?? '');
  if (id === superAdmin.id) {
    redirect('/admin/admins?error=' + encodeURIComponent('نمی‌توانید حساب خودتان را حذف کنید'));
  }
  const target = await prisma.adminUser.findUnique({ where: { id } });
  if (target?.role === 'SUPER_ADMIN') {
    const activeSupers = await prisma.adminUser.count({ where: { role: 'SUPER_ADMIN', isActive: true } });
    if (activeSupers <= 1) {
      redirect('/admin/admins?error=' + encodeURIComponent('حداقل یک ابرمدیر فعال باید باقی بماند'));
    }
  }
  await prisma.adminUser.delete({ where: { id } });
  await logActivity(superAdmin.id, 'admin.delete', target?.username ?? id);
  redirect('/admin/admins?msg=deleted');
}

/* ─────────── حساب شخصی ─────────── */

/** تغییر رمز حساب فعلی توسط خود کاربر (نشست‌های دیگر ابطال می‌شوند) */
export async function changeOwnPasswordAction(formData: FormData): Promise<void> {
  const me = await getCurrentAdmin();
  if (!me) redirect('/admin/login');

  const current = String(formData.get('currentPassword') ?? '');
  const p1 = String(formData.get('password') ?? '');
  const p2 = String(formData.get('password2') ?? '');

  const parsed = passwordChangeSchema.safeParse({ password: p1 });
  if (!parsed.success) {
    redirect(`/admin/account?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? 'رمز نامعتبر')}`);
  }
  if (p1 !== p2) {
    redirect(`/admin/account?error=${encodeURIComponent('تکرار رمز با رمز جدید یکسان نیست')}`);
  }
  const row = await prisma.adminUser.findUnique({ where: { id: me.id } });
  if (!row || !verifyPassword(current, row.passwordHash)) {
    redirect(`/admin/account?error=${encodeURIComponent('رمز فعلی نادرست است')}`);
  }
  await prisma.adminUser.update({ where: { id: me.id }, data: { passwordHash: hashPassword(p1) } });
  // ابطال نشست‌های دیگر؛ نشست فعلی باقی می‌ماند
  await revokeOtherSessions(me.id);
  await logActivity(me.id, 'account.password_changed');
  redirect('/admin/account?msg=password_changed');
}

/* ─────────── تنظیمات ─────────── */

export async function saveSettingsAction(formData: FormData): Promise<void> {
  // تنظیمات برند/تماس فقط با ابرمدیر
  const admin = await requireSuperAdmin();
  const parsed = settingsSchema.safeParse({
    site_name: String(formData.get('site_name') ?? ''),
    site_slogan: String(formData.get('site_slogan') ?? ''),
    site_owner: String(formData.get('site_owner') ?? ''),
    about_text: String(formData.get('about_text') ?? ''),
    contact_email: String(formData.get('contact_email') ?? ''),
    contact_phone: String(formData.get('contact_phone') ?? ''),
    contact_address: String(formData.get('contact_address') ?? ''),
    ticker_window_hours: String(formData.get('ticker_window_hours') ?? '24'),
    ticker_max_items: String(formData.get('ticker_max_items') ?? '10'),
  });
  if (!parsed.success) {
    redirect(`/admin/settings?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? 'ورودی نامعتبر')}`);
  }
  await saveSettings(Object.fromEntries(Object.entries(parsed.data).map(([k, v]) => [k, String(v)])));
  await logActivity(admin.id, 'settings.save');
  revalidatePath('/', 'layout');
  redirect('/admin/settings?msg=saved');
}
