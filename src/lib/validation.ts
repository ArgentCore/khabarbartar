import { z } from 'zod';

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const optionalUuid = z
  .string()
  .trim()
  .max(40)
  .refine((v) => v === '' || uuidRegex.test(v), 'شناسه نامعتبر است')
  .transform((v) => (v === '' ? null : v))
  .nullish()
  .transform((v) => v ?? null);

export const articleSchema = z.object({
  title: z.string().trim().min(3, 'عنوان باید حداقل ۳ نویسه باشد').max(200),
  slug: z
    .string()
    .trim()
    .min(3, 'نشانی باید حداقل ۳ نویسه باشد')
    .max(120)
    .regex(slugRegex, 'نشانی فقط می‌تواند شامل حروف لاتین کوچک، عدد و خط تیره باشد'),
  summary: z.string().trim().min(10, 'خلاصه باید حداقل ۱۰ نویسه باشد').max(500),
  content: z.string().min(10, 'متن خبر باید حداقل ۱۰ نویسه باشد').max(200_000),
  categoryId: z.string().regex(uuidRegex, 'دسته را انتخاب کنید'),
  newsType: z.enum(['ORIGINAL', 'REPOST', 'ANALYSIS', 'REPORT']),
  sourceName: z.string().trim().max(120).optional().default(''),
  sourceUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === '' || /^https?:\/\/.+/.test(v), 'لینک منبع باید با http/https شروع شود')
    .optional()
    .default(''),
  publishedAt: z.string().trim().optional().default(''),
  seoTitle: z.string().trim().max(200).optional().default(''),
  seoDescription: z.string().trim().max(400).optional().default(''),
  tags: z.string().trim().max(400).optional().default(''),
  showInTicker: z.union([z.literal('on'), z.literal(''), z.boolean()]).transform((v) => v === 'on' || v === true),
  mainImageId: optionalUuid,
  videoId: optionalUuid,
  audioId: optionalUuid,
});
export type ArticleInput = z.infer<typeof articleSchema>;

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'نام دسته باید حداقل ۲ نویسه باشد').max(60),
  slug: z.string().trim().min(2).max(60).regex(slugRegex, 'نشانی فقط حروف لاتین کوچک/عدد/خط تیره'),
  order: z.coerce.number().int().min(0).max(999).default(0),
  isActive: z.union([z.literal('on'), z.literal(''), z.boolean()]).transform((v) => v === 'on' || v === true),
});

export const adminSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'نام کاربری حداقل ۳ نویسه')
    .max(40)
    .regex(/^[a-zA-Z0-9._-]+$/, 'نام کاربری فقط حروف لاتین، عدد و . _ - مجاز است'),
  password: z
    .string()
    .min(8, 'رمز عبور باید حداقل ۸ نویسه باشد')
    .max(100)
    .regex(/[A-Za-z]/, 'رمز باید حداقل یک حرف داشته باشد')
    .regex(/[0-9]/, 'رمز باید حداقل یک رقم داشته باشد'),
  role: z.enum(['SUPER_ADMIN', 'ADMIN']),
});

export const passwordChangeSchema = z.object({
  password: z
    .string()
    .min(8, 'رمز عبور باید حداقل ۸ نویسه باشد')
    .max(100)
    .regex(/[A-Za-z]/, 'رمز باید حداقل یک حرف داشته باشد')
    .regex(/[0-9]/, 'رمز باید حداقل یک رقم داشته باشد'),
});

export const settingsSchema = z.object({
  site_name: z.string().trim().min(2).max(60),
  site_slogan: z.string().trim().max(120),
  site_owner: z.string().trim().max(80),
  about_text: z.string().trim().max(3000),
  contact_email: z.string().trim().max(120).refine((v) => v === '' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), 'ایمیل نامعتبر است').default(''),
  contact_phone: z.string().trim().max(40).default(''),
  contact_address: z.string().trim().max(300).default(''),
  ticker_window_hours: z.coerce.number().int().min(1).max(168),
  ticker_max_items: z.coerce.number().int().min(1).max(30),
});

export const setupSchema = z.object({
  secret: z.string().trim().min(8, 'کد راه‌اندازی نامعتبر است').max(200),
  username: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(/^[a-zA-Z0-9._-]+$/, 'نام کاربری فقط حروف لاتین، عدد و . _ - مجاز است'),
  password: z
    .string()
    .min(8, 'رمز عبور باید حداقل ۸ نویسه باشد')
    .max(100)
    .regex(/[A-Za-z]/, 'رمز باید حداقل یک حرف داشته باشد')
    .regex(/[0-9]/, 'رمز باید حداقل یک رقم داشته باشد'),
});
