import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const CATEGORIES: Array<{ slug: string; name: string; order: number }> = [
  { slug: 'politics', name: 'سیاسی', order: 1 },
  { slug: 'social', name: 'اجتماعی', order: 2 },
  { slug: 'economy', name: 'اقتصادی', order: 3 },
  { slug: 'culture-art', name: 'فرهنگ و هنر', order: 4 },
  { slug: 'international', name: 'بین‌الملل', order: 5 },
  { slug: 'provinces', name: 'استان‌ها', order: 6 },
  { slug: 'incidents', name: 'حوادث', order: 7 },
  { slug: 'sports', name: 'ورزشی', order: 8 },
  { slug: 'tech-science', name: 'فناوری و علم', order: 9 },
  { slug: 'health', name: 'سلامت', order: 10 },
  { slug: 'environment', name: 'محیط زیست', order: 11 },
  { slug: 'education', name: 'آموزش و دانشگاه', order: 12 },
];

const DEFAULT_SETTINGS: Record<string, string> = {
  site_name: 'خبر برتر',
  site_slogan: 'سرعت و دقت، رمز صحت',
  site_owner: 'علی احمدی',
  about_text:
    'خبر برتر یک پایگاه خبری است که با شعار «سرعت و دقت، رمز صحت» فعالیت می‌کند. این متن نمونه است و می‌توانید آن را از پنل مدیریت در بخش «تنظیمات» ویرایش کنید.',
  contact_email: '',
  contact_phone: '',
  contact_address: '',
  ticker_window_hours: '24',
  ticker_max_items: '10',
};

async function main() {
  for (const c of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, order: c.order },
      create: { slug: c.slug, name: c.name, order: c.order },
    });
  }
  console.log(`categories ready: ${CATEGORIES.length}`);

  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await prisma.siteSetting.upsert({
      where: { key },
      update: {},
      create: { key, value },
    });
  }
  console.log(`settings ready: ${Object.keys(DEFAULT_SETTINGS).length}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
