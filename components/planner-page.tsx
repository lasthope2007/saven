import { db, type Query, param } from "@/lib/db";
import { part, specLabels } from "@/lib/catalog";
import { slots } from "@/lib/rules";
import { Page, Demo, context, Empty } from "./ui";
import { Planner } from "./planner";
export async function PlannerPage({
  searchParams,
  build = false,
}: {
  searchParams: Query;
  build?: boolean;
}) {
  const q = await searchParams;
  const [data, items, cats] = await Promise.all([
    context(),
    db.product.findMany({
      where: {
        status: "PUBLISHED",
        categoryId: build ? { in: Object.keys(slots) } : undefined,
      },
      include: {
        picks: {
          where: { status: "PUBLISHED" },
          orderBy: { updatedAt: "desc" },
          take: 1,
          select: { reason: true, limits: true },
        },
      },
      orderBy: { name: "asc" },
    }),
    db.category.findMany(),
  ]);
  const categories = cats.map((c) => ({
    name: c.name,
    slug: c.slug,
    fields: specLabels(c.fields),
  }));
  const initial: string[] = [],
    seen = new Set<string>();
  for (const slug of param(q.ids).split(",")) {
    const c = items.find((i) => i.slug === slug)?.categoryId;
    if (
      !c ||
      initial.includes(slug) ||
      (build ? seen.has(c) : initial.length >= 4 || (seen.size && !seen.has(c)))
    )
      continue;
    seen.add(c);
    initial.push(slug);
  }
  return (
    <Page title={build ? "اسمبل سیستم" : "مقایسه محصولات"}>
      <Demo data={data} />
      {items.length ? (
        <Planner
          key={initial.join(",") + param(q.profile)}
          usage={param(q.profile)}
          initial={initial}
          build={build}
          rate={data.rate}
          products={items.map((p) => ({
            ...part(p),
            advantage: p.picks[0]?.reason,
            limitation: p.picks[0]?.limits,
          }))}
          categories={categories}
        />
      ) : (
        <Empty />
      )}
    </Page>
  );
}
