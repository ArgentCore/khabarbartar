import 'server-only';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import type { Readable } from 'node:stream';
import { existsSync } from 'node:fs';
import path from 'node:path';

/**
 * لایه انتزاعی ذخیره‌سازی رسانه.
 * ارائه‌دهنده فعلی: دیسک محلی (MEDIA_STORAGE_DIR).
 * برای تعویض به S3-سازگار (آروان/لیارا/Garage) فقط همین فایل تغییر می‌کند؛
 * رابط StorageProvider در کل برنامه ثابت است.
 */
export interface StorageProvider {
  put(key: string, data: Buffer): Promise<void>;
  get(key: string): Promise<Buffer>;
  /** اندازه فایل به بایت (برای ارسال تکه‌ای ویدیو/صدا بدون خواندن کل فایل در حافظه) */
  size(key: string): Promise<number>;
  /** جریان خواندن بخشی از فایل [start, end]؛ برای فایل‌های بزرگ ضروری است */
  stream(key: string, start?: number, end?: number): Readable;
  delete(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}

/** کلید مجاز: فقط حروف/اعداد/خط تیره/اسلش — جلوگیری از path traversal */
function sanitizeKey(key: string): string {
  if (!/^[a-z0-9][a-z0-9/._-]*$/i.test(key) || key.includes('..')) {
    throw new Error(`کلید ذخیره‌سازی نامعتبر است: ${key}`);
  }
  return key;
}

class LocalDiskProvider implements StorageProvider {
  private root(): string {
    const dir = process.env.MEDIA_STORAGE_DIR;
    if (!dir) throw new Error('MEDIA_STORAGE_DIR تنظیم نشده است');
    return path.resolve(/* turbopackIgnore: true */ process.cwd(), dir);
  }

  private resolve(key: string): string {
    const safe = sanitizeKey(key);
    const full = path.resolve(this.root(), safe);
    if (!full.startsWith(this.root())) {
      throw new Error('مسیر ذخیره‌سازی خارج از ریشه مجاز است');
    }
    return full;
  }

  async put(key: string, data: Buffer): Promise<void> {
    const full = this.resolve(key);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, data);
  }

  async get(key: string): Promise<Buffer> {
    return readFile(this.resolve(key));
  }

  async size(key: string): Promise<number> {
    const info = await stat(this.resolve(key));
    return info.size;
  }

  stream(key: string, start?: number, end?: number): Readable {
    return createReadStream(this.resolve(key), { start, end });
  }

  async delete(key: string): Promise<void> {
    const full = this.resolve(key);
    if (existsSync(full)) await unlink(full);
  }

  async exists(key: string): Promise<boolean> {
    return existsSync(this.resolve(key));
  }
}

export const storage: StorageProvider = new LocalDiskProvider();

/** ساخت کلید استاندارد برای فایل جدید: kind/1404/mm/uuid.ext */
export function buildStorageKey(kind: string, ext: string): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const uuid = randomUUID();
  return `${kind}/${y}/${m}/${uuid}.${ext}`;
}

/** هش محتوا برای یکتاسازی/بررسی */
export function contentHash(data: Buffer): string {
  return createHash('sha256').update(data).digest('hex').slice(0, 32);
}
