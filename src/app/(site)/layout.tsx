import Header from '@/components/site/Header';
import Footer from '@/components/site/Footer';

/** لایه سایت عمومی: هدر + محتوا + فوتر (پنل مدیریت و ورود خارج از این گروه‌اند) */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
