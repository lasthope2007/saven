import { catalogOnly, db, type Query, param, published } from "@/lib/db";
import { productFilter } from "@/lib/pages";
import { part, specLabels } from "@/lib/catalog";
import { slots } from "@/lib/rules";
import { Page, Demo, context, Empty } from "./ui";
import { Planner } from "./planner";
import { restore, sharedIds } from "@/lib/sharing";
export async function PlannerPage({
  searchParams,
  build = false,
}: {
  searchParams: Query;
  build?: boolean;
}) {
  const q = await searchParams;
  const search = param(q.find);
  const selected = sharedIds(q.ids, build).ids;
  const where = {
    ...published,
    categoryId: build ? { in: Object.keys(slots) } : undefined,
  };
  const select = {
    slug: true,
    name: true,
    categoryId: true,
    images: true,
    demo: true,
    usd: true,
    specs: true,
    picks: {
      where: { status: "PUBLISHED" },
      orderBy: { updatedAt: "desc" },
      take: 1,
      select: { reason: true, limits: true },
    },
  } as const;
  const [data, chosen, cats] = await Promise.all([
    context(),
    db.product.findMany({
      where: { ...where, slug: { in: selected } },
      select,
    }),
    db.category.findMany({
      where: build
        ? { slug: { in: Object.keys(slots) } }
        : { products: { some: published } },
      select: {
        slug: true,
        name: true,
        fields: true,
        products: {
          where: { ...published, ...productFilter(search) },
          select,
          orderBy: [{ name: "asc" }, { slug: "asc" }],
          take: 13,
        },
      },
    }),
  ]);
  const matches = cats.flatMap((c) => c.products.slice(0, 12));
  const items = [
    ...chosen,
    ...matches.filter((m) => !selected.includes(m.slug)),
  ];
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
      {cats.length ? (
        <Planner
          catalogOnly={catalogOnly}
          key={initial.join(",") + param(q.profile) + search}
          search={search}
          limited={cats.some((c) => c.products.length > 12)}
          empty={!matches.length}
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
