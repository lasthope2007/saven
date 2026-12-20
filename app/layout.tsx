import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource-variable/vazirmatn";
import "./style.css";
import "./planner.css";
import { Header } from "@/components/header";
import { current } from "@/lib/auth";
import { catalogOnly, db, site, preventIndexing } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const description =
    (await db.setting.findUnique({ where: { key: "seo" } }))?.value ||
    "ساون، راهنمای فارسی مقایسه محصولات دیجیتال، بررسی قیمت و انتخاب قطعات کامپیوتر";
  return {
    metadataBase: new URL(site),
    title: { default: "ساون | هوشمندانه‌تر انتخاب کن", template: "%s | ساون" },
    icons: { icon: "/whale.svg" },
    description,
    openGraph: {
      siteName: "ساون",
      locale: "fa_IR",
      description,
      images: ["/hero.webp"],
    },
    twitter: { card: "summary_large_image" },
    robots: (await preventIndexing())
      ? { index: false, follow: false }
      : undefined,
  };
}
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await current();
  return (
    <html dir="rtl" lang="fa" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.dataset.mode=localStorage.mode||'light'}catch{}",
          }}
        />
        <a className="skip" href="#main">
          رفتن به محتوا
        </a>
        <div className="wrap">
          <Header
            catalogOnly={catalogOnly}
            user={user?.name}
            studio={!!user && user.role !== "USER"}
          />
          <main id="main" tabIndex={-1}>
            {children}
          </main>
          <footer>
            <strong>ساون</strong>
            <Link href="/about">درباره ما</Link>
            {!catalogOnly && <Link href="/contact">تماس</Link>}
            <Link href="/terms">شرایط استفاده</Link>
            <Link href="/privacy">حریم خصوصی</Link>
            {!catalogOnly && <Link href="/community">سیستم‌های کاربران</Link>}
            <Link href="/builds">سیستم‌های آماده</Link>
            <span className="mr-auto">SAVEN © {new Date().getFullYear()}</span>
          </footer>
        </div>
      </body>
    </html>
  );
}
