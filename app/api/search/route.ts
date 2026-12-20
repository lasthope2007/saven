import { catalogOnly, db, visible, publicSet } from "@/lib/db";
import { normalizeQuery } from "@/lib/catalog";
import { searchBucket, withinLimit } from "@/lib/write-limit";
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 100);
  if (!q) return Response.json([]);
  if (!(await withinLimit(searchBucket(req.headers), "search")))
    return Response.json([], {
      status: 429,
      headers: { "Retry-After": "60", "Cache-Control": "private, no-store" },
    });
  const filter = { contains: normalizeQuery(q), mode: "insensitive" as const };
  const [products, categories, brands, articles, builds, listings] =
    await Promise.all([
      db.product.findMany({
        where: {
          ...visible,
          OR: [
            { name: filter },
            { summary: filter },
            { category: { name: filter } },
            { brand: { name: filter } },
          ],
        },
        select: { name: true, slug: true },
        take: 5,
      }),
      db.category.findMany({
        where: { name: filter },
        select: { name: true, slug: true },
        take: 2,
      }),
      db.brand.findMany({
        where: { name: filter },
        select: { name: true, id: true },
        take: 2,
      }),
      db.article.findMany({
        where: { status: "PUBLISHED", title: filter },
        select: { title: true, slug: true },
        take: 2,
      }),
      db.selection.findMany({
        where: { ...publicSet, title: filter },
        select: {
          title: true,
          items: { select: { productId: true }, orderBy: { position: "asc" } },
          profile: true,
        },
        take: 2,
      }),
      catalogOnly
        ? []
        : db.listing.findMany({
            where: { status: "APPROVED", title: filter },
            select: { title: true, id: true },
            take: 2,
          }),
    ]);
  return Response.json([
    ...products.map((p) => ({
      name: p.name,
      kind: "محصول",
      href: "/products/" + p.slug,
    })),
    ...categories.map((c) => ({
      name: c.name,
      kind: "دسته",
      href: "/products?category=" + c.slug,
    })),
    ...brands.map((b) => ({
      name: b.name,
      kind: "برند",
      href: "/products?brand=" + b.id,
    })),
    ...articles.map((a) => ({
      name: a.title,
      kind: "مقاله",
      href: "/articles/" + a.slug,
    })),
    ...builds.map((s) => ({
      name: s.title,
      kind: "سیستم آماده",
      href:
        "/builder?ids=" +
        s.items.map((i) => i.productId).join(",") +
        "&profile=" +
        encodeURIComponent(s.profile),
    })),
    ...listings.map((l) => ({
      name: l.title,
      kind: "سیستم کاربر",
      href: "/community?listing=" + l.id,
    })),
  ]);
}
