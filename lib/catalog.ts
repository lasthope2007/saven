import type { Product, Prisma } from "@prisma/client";
import { catalogOnly, db, visible, publicSet, setItems } from "./db";
import type { Specs, Part } from "./rules";
export const part = (
  p: Pick<
    Product,
    "name" | "slug" | "categoryId" | "images" | "demo" | "specs" | "usd"
  >,
): Part => ({
  name: p.name,
  slug: p.slug,
  categoryId: p.categoryId,
  images: p.images,
  demo: p.demo,
  specs: p.specs as Specs,
  usd: p.usd?.toString() || null,
});
export function specLabels(v: Prisma.JsonValue) {
  return v as Specs;
}
export function normalizeQuery(q: string) {
  return q.replace(/ي/g, "ی").replace(/ك/g, "ک");
}
export async function searchOther(q: string) {
  const filter = { contains: normalizeQuery(q), mode: "insensitive" as const };
  const [articles, sets, listings, cats, brands] = await Promise.all([
    db.article.findMany({
      where: { status: "PUBLISHED", OR: [{ title: filter }, { body: filter }] },
      take: 8,
    }),
    db.selection.findMany({
      where: { ...publicSet, OR: [{ title: filter }, { profile: filter }] },
      include: setItems,
      take: 8,
    }),
    catalogOnly
      ? []
      : db.listing.findMany({
          where: {
            status: "APPROVED",
            OR: [{ title: filter }, { parts: filter }],
          },
          take: 8,
        }),
    db.category.findMany({ where: { name: filter }, take: 10 }),
    db.brand.findMany({ where: { name: filter }, take: 10 }),
  ]);
  return { articles, sets, listings, cats, brands };
}
export const available = { ...visible, status: "PUBLISHED" as const };
