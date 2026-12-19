import type { Metadata } from "next";
import { pageWindow } from "./pages";
import { sharedIds } from "./sharing";
export function featuredPair(
  text: string,
  items: { slug: string; categoryId: string }[],
) {
  const { ids, invalid } = sharedIds(text, false);
  const [a, b] = ids.map((id) => items.find((p) => p.slug === id));
  return !invalid && ids.length === 2 && a && b && a.categoryId === b.categoryId
    ? ids
    : [];
}
export function canonical(path: string, raw: string) {
  const { page } = pageWindow(raw);
  return page > 1
    ? path + (path.includes("?") ? "&" : "?") + "page=" + page
    : path;
}
export function social(
  site: string,
  path: string,
  title: string,
  description: string,
  image?: string | null,
  article = false,
): Metadata {
  const url = new URL(path, site).href;
  const images = [new URL(image || "/hero.webp", site).href];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      siteName: "ساون",
      locale: "fa_IR",
      type: article ? "article" : "website",
      title,
      description,
      url,
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
