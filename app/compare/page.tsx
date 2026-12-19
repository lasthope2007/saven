import { PlannerPage } from "@/components/planner-page";
import { db, param, type Query } from "@/lib/db";
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Query;
}) {
  const ids = param((await searchParams).ids)
    .split(",")
    .filter(Boolean)
    .slice(0, 4);
  const rows =
    ids.length > 1
      ? await db.product.findMany({
          where: { slug: { in: ids }, status: "PUBLISHED" },
          select: { slug: true, name: true, categoryId: true },
          orderBy: { slug: "asc" },
        })
      : [];
  const valid =
    rows.length >= 2 && new Set(rows.map((p) => p.categoryId)).size === 1;
  return {
    title: valid
      ? "مقایسه " + rows.map((p) => p.name).join(" و ")
      : "مقایسه محصولات",
    alternates: {
      canonical: valid
        ? "/compare?ids=" + rows.map((p) => p.slug).join(",")
        : "/compare",
    },
  };
}
export default function Compare({ searchParams }: { searchParams: Query }) {
  return <PlannerPage searchParams={searchParams} />;
}
