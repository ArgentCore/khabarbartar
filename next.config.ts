import type { NextConfig } from "next";

/**
 * میزبان‌های اضافی مجاز برای Server Actions.
 * اگر سایت پشت پراکسی/CDN اجرا شود و پراکسی هدر x-forwarded-host عمومی را
 * عبور ندهد، دامنه عمومی را در متغیر SERVER_ACTION_ALLOWED_ORIGINS
 * (با ویرگول جدا) قرار دهید.
 */
const extraOrigins = (process.env.SERVER_ACTION_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    serverActions: {
      // سقف بدنه اکشن؛ متن خبر حداکثر ۲۰۰٫۰۰۰ نویسه است
      bodySizeLimit: "4mb",
      ...(extraOrigins.length > 0 ? { allowedOrigins: extraOrigins } : {}),
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
