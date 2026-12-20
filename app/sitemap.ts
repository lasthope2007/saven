import { catalogOnly, site, db, published, preventIndexing } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  if (await preventIndexing()) return [];
  const products = await db.product.findMany({
    where: { ...published, demo: false },
    select: { slug: true, updatedAt: true },
  });
  const articles = await db.article.findMany({
    where: { status: "PUBLISHED" },
    select: { slug: true, updatedAt: true },
  });
  const categories = await db.category.findMany({
    where: { products: { some: { ...published, demo: false } } },
    select: { slug: true },
  });
  return [
    ...categories.map((c) => ({ url: site + "/products?category=" + c.slug })),
    ...[
      "",
      "products",
      "advisor",
      "compare",
      "builder",
      "builds",
      ...(catalogOnly ? [] : ["community", "contact"]),
      "articles",
      "picks",
      "prices",
      "about",
      "privacy",
      "terms",
    ].map((v) => ({ url: site + "/" + v })),
    ...products.map((p) => ({
      url: site + "/products/" + p.slug,
      lastModified: p.updatedAt,
    })),
    ...articles.map((a) => ({
      url: site + "/articles/" + a.slug,
      lastModified: a.updatedAt,
    })),
  ];
}
