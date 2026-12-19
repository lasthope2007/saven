import { db, type Query, param } from "@/lib/db";
import { part, specLabels } from "@/lib/catalog";
import { slots } from "@/lib/rules";
import { Page, Demo, context, Empty } from "./ui";
import { Planner } from "./planner";
import { restore } from "@/lib/sharing";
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
  const { initial, missing, invalid } = restore(q.ids, build, items);
  return (
    <Page title={build ? "اسمبل سیستم" : "مقایسه محصولات"}>
      <Demo data={data} />
      {invalid && (
        <p className="panel" role="alert">
          پیوند ناقص یا نامعتبر است. فهرست انتخاب‌ها را بررسی کنید.
        </p>
      )}
      {!!missing.length && (
        <p className="panel" role="alert">
          این موارد در دسترس نیستند یا با انتخاب‌ها هم‌خوانی ندارند و در جمع
          قیمت لحاظ نشده‌اند:{" "}
          <bdi className="break-all">{missing.join("، ")}</bdi>
        </p>
      )}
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
