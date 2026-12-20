"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import {
  House,
  ChevronDown,
  Scale,
  Settings,
  Star,
  Newspaper,
  LayoutGrid,
  Heart,
  UserRound,
  Sun,
  Moon,
  Menu,
  X,
  Boxes,
} from "lucide-react";
const nav = [
  ["خانه", "/", House],
  ["محصولات", "/products", Boxes],
  ["مقایسه", "/compare", Scale],
  ["اسمبل سیستم", "/builder", Settings],
  ["پیشنهادها", "/picks", Star],
  ["تحلیل و بررسی", "/articles", Newspaper],
  ["بیشتر", "/more", LayoutGrid],
] as const;
const links = [
  ["سیستم‌های آماده", "/builds"],
  ["سیستم‌های کاربران", "/community"],
  ["تحلیل قیمت", "/prices"],
  ["دستیار انتخاب", "/advisor"],
  ["درباره ساون", "/about"],
];
const cats = [
  ["همه محصولات", "/products"],
  ["گوشی موبایل", "/products?category=phone"],
  ["لپ‌تاپ", "/products?category=laptop"],
  ["قطعات کامپیوتر", "/products?category=parts"],
];
export function Header({
  user,
  studio,
  catalogOnly,
}: {
  user?: string;
  studio: boolean;
  catalogOnly: boolean;
}) {
  const more = links.filter(([, url]) => !catalogOnly || url !== "/community");
  const path = usePathname(),
    ref = useRef<HTMLElement>(null);
  const [open, set] = useState("");
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) set("");
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  const toggle = (s: string) => set(open === s ? "" : s);
  return (
    <header
      ref={ref}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          ref.current
            ?.querySelector<HTMLButtonElement>("button[aria-expanded=true]")
            ?.focus();
          set("");
        }
      }}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) set("");
      }}
    >
      <button
        className="round hamburger"
        aria-label="فهرست"
        aria-expanded={open === "menu"}
        onClick={() => toggle("menu")}
      >
        {open === "menu" ? <X /> : <Menu />}
      </button>
      <Link className="logo" href="/" aria-label="خانه ساون">
        <Image src="/whale.svg" width={70} height={56} alt="" priority />
        <span>
          S<span className="a">A</span>VEN
          <small>Smart Tech. Better Choice.</small>
        </span>
      </Link>
      <nav
        aria-label="پیمایش اصلی"
        className={open === "menu" ? "expanded" : ""}
      >
        {nav.map(([title, url, I]) => (
          <div key={url} className={path === url ? "active" : ""}>
            {url === "/more" || url === "/products" ? (
              <>
                <button
                  aria-expanded={open === url}
                  onClick={() => toggle(url)}
                >
                  {url === "/more" ? <I /> : <ChevronDown />}
                  {title}
                </button>
                {open === url && (
                  <div className="dropdown">
                    {(url === "/more" ? more : cats).map(([v, u]) => (
                      <Link key={u} href={u}>
                        {v}
                      </Link>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <Link href={url}>
                <I />
                {title}
              </Link>
            )}
          </div>
        ))}
        {open === "menu" && <Link href="/products">محصولات</Link>}
        {open === "menu" &&
          more.map(([t, h]) => (
            <Link key={h} href={h}>
              {t}
            </Link>
          ))}
      </nav>
      <div className="account">
        {!catalogOnly && (
          <>
            {studio && <Link href="/studio">استودیو</Link>}
            <Link
              className="round login"
              aria-label={user ? "حساب کاربری" : "ورود / ثبت‌نام"}
              href={user ? "/account" : "/login"}
            >
              <UserRound />
              <span>{user || "ورود / ثبت‌نام"}</span>
            </Link>
            <Link
              className="round fav"
              aria-label="ذخیره‌شده‌ها"
              href="/account#saved"
            >
              <Heart />
            </Link>
          </>
        )}
        <button
          className="round mode"
          aria-label="تغییر حالت روشن و تیره"
          onClick={() => {
            const d = document.documentElement.dataset;
            d.mode = d.mode === "dark" ? "light" : "dark";
            localStorage.mode = d.mode;
          }}
        >
          <Sun />
          <Moon />
        </button>
      </div>
    </header>
  );
}
