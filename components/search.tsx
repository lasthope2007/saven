"use client";
import { Search } from "lucide-react";
import { useState, useEffect, useId } from "react";
import Link from "next/link";
export function SearchBox({ initial = "" }: { initial?: string }) {
  const list = useId();
  const [q, set] = useState(initial),
    [focus, show] = useState(false),
    [items, fill] = useState<{ name: string; href: string; kind: string }[]>(
      [],
    );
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
        const input = e.currentTarget.querySelector("input");
        if (e.key === "Escape") {
          input?.focus();
          show(false);
        }
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          const links = [...e.currentTarget.querySelectorAll("a")];
          if (!links.length) return;
          e.preventDefault();
          const index = links.findIndex((a) => a === document.activeElement);
          const next = index + (e.key === "ArrowDown" ? 1 : -1);
          if (next < 0 || next >= links.length) input?.focus();
          else links[next].focus();
        }
      }}
    >
      <button className="primary">جستجو</button>
      <input
        autoComplete="off"
        name="q"
        value={q}
        aria-label="جستجو"
        aria-controls={focus && q && items.length ? list : undefined}
        placeholder="دنبال چه محصولی هستی؟"
        onChange={(e) => {
          set(e.target.value);
          fill([]);
          show(true);
        }}
        onFocus={() => show(true)}
      />
      <Search />
      <span className="sr-only" role="status">
        {focus && q && items.length > 0
          ? items.length + " پیشنهاد، با کلیدهای بالا و پایین انتخاب کنید"
          : ""}
      </span>
      {focus && q && items.length > 0 && (
        <div id={list} className="dropdown max-h-80 overflow-y-auto">
          {items.map((p, i) => (
            <Link
              prefetch={false}
              href={p.href}
              key={p.href + i}
              onClick={() => show(false)}
            >
              <small className="ml-3">{p.kind}</small> <bdi>{p.name}</bdi>
            </Link>
          ))}
        </div>
      )}
    </form>
  );
}
