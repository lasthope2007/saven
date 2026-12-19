"use client";
import { Search } from "lucide-react";
import { useState, useEffect } from "react";
import Link from "next/link";
export function SearchBox({ initial = "" }: { initial?: string }) {
  const [q, set] = useState(initial),
    [focus, show] = useState(false),
    [items, fill] = useState<{ name: string; slug: string }[]>([]);
  useEffect(() => {
    if (!focus || !q.trim()) return;
    const controller = new AbortController();
    const t = setTimeout(
      () =>
        fetch("/api/search?q=" + encodeURIComponent(q), {
          signal: controller.signal,
        })
          .then((r) => (r.ok ? r.json() : []))
          .then(fill)
          .catch(() => {}),
      220,
    );
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [q, focus]);
  return (
    <form
      className="search"
      action="/products"
      role="search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) show(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") show(false);
      }}
    >
      <button className="primary">جستجو</button>
      <input
        autoComplete="off"
        name="q"
        value={q}
        aria-label="جستجو"
        placeholder="دنبال چه محصولی هستی؟"
        onChange={(e) => {
          set(e.target.value);
          fill([]);
          show(true);
        }}
        onFocus={() => show(true)}
      />
      <Search />
      {focus && q && items.length > 0 && (
        <div className="dropdown">
          {items.map((p) => (
            <Link href={"/products/" + p.slug} key={p.slug}>
              {p.name}
            </Link>
          ))}
        </div>
      )}
    </form>
  );
}
