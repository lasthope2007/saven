import { PlannerPage } from "@/components/planner-page";
import { db, published, type Query } from "@/lib/db";
import { sharedIds } from "@/lib/sharing";
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Query;
}) {
  const { ids, invalid } = sharedIds((await searchParams).ids, false);
  const rows =
    ids.length > 1
      ? await db.product.findMany({
          where: { slug: { in: ids }, ...published },
          select: { slug: true, name: true, categoryId: true },
          orderBy: { slug: "asc" },
        })
      : [];
  const valid =
    !invalid &&
    rows.length === ids.length &&
    rows.length >= 2 &&
    new Set(rows.map((p) => p.categoryId)).size === 1;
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
