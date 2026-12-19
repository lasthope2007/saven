import Link from "next/link";
import { Prisma } from "@prisma/client";
import { db, param, visible, type Query } from "@/lib/db";
import { searchOther, specLabels, normalizeQuery } from "@/lib/catalog";
import {
  Cards,
  Empty,
  context,
  Page,
  Demo,
  Title,
  BuildCard,
  Story,
} from "@/components/ui";
import { SearchBox } from "@/components/search";
import { numberSpec } from "@/lib/metrics";
import { canonical } from "@/lib/discovery";
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Query;
}) {
  const s = await searchParams;
  const key = param(s.category);
  const c = key ? await db.category.findUnique({ where: { slug: key } }) : null;
  return {
    title: c?.name || "محصولات و جستجو",
    alternates: {
      canonical: canonical(
        c ? "/products?category=" + c.slug : "/products",
        param(s.page),
      ),
    },
    ...(param(s.q) ? { robots: { index: false } } : {}),
  };
}
export default async function Catalog({
  searchParams,
}: {
  searchParams: Query;
}) {
  const s = await searchParams,
    q = param(s.q),
    category = param(s.category),
    brand = param(s.brand),
    sort = param(s.sort),
    spec = param(s.spec);
  const page = Math.min(10000, Math.max(1, parseInt(param(s.page)) || 1));
  const [data, cats, brands, other] = await Promise.all([
    context(),
    db.category.findMany({ orderBy: { name: "asc" } }),
    db.brand.findMany({ orderBy: { name: "asc" } }),
    q ? searchOther(q) : null,
  ]);
  const selected = cats.find((c) => c.slug === category);
  const filter = { contains: normalizeQuery(q), mode: "insensitive" as const };
  const where: Prisma.ProductWhereInput = { ...visible };
  if (q)
    where.OR = [
      { name: filter },
      { model: filter },
      { summary: filter },
      { brand: { name: filter } },
      { category: { name: filter } },
    ];
  if (category)
    where.categoryId = {
      in: [
        category,
        ...cats.filter((c) => c.parentId === category).map((c) => c.slug),
        ...(category === "headphones" ? ["earbuds"] : []),
      ],
    };
  if (brand) where.brandId = brand;
  const fields = specLabels(selected?.fields || {});
  const operator = param(s.operator);
  if (Object.hasOwn(fields, spec) && param(s.value)) {
    if (operator === "min" || operator === "max") {
      const threshold = numberSpec(spec, param(s.value));
      if (threshold === null)
        return (
          <Page title="فیلتر عددی">
            <Empty>برای این ویژگی مقدار عددی با واحد معتبر وارد کنید.</Empty>
            <Link href={"/products?category=" + category}>بازگشت به دسته</Link>
          </Page>
        );
      const distinct = await db.$queryRaw<
        { value: string }[]
      >`SELECT DISTINCT specs->>${spec}::text AS value FROM "Product" WHERE "categoryId"=${category} AND status IN ('PUBLISHED','INCOMPLETE','UNAVAILABLE') AND specs ? ${spec}::text LIMIT 501`;
      if (distinct.length > 500)
        return (
          <Page title="فیلتر عددی">
            <Empty>تنوع مقادیر بالاست. از فیلتر متنی استفاده کنید.</Empty>
            <Link href={"/products?category=" + category}>بازگشت به دسته</Link>
          </Page>
        );
      const matches = distinct.filter(({ value }) => {
        const n = numberSpec(spec, value);
        return (
          n !== null && (operator === "min" ? n >= threshold : n <= threshold)
        );
      });
      if (!matches.length) where.slug = { in: [] };
      else
        where.AND = {
          OR: matches.map(({ value }) => ({
            specs: { path: [spec], equals: value },
          })),
        };
    } else where.specs = { path: [spec], string_contains: param(s.value) };
  }
  const min = param(s.min),
    max = param(s.max);
  if (
    data.rate &&
    (min || max) &&
    /^\d{0,22}$/.test(min) &&
    /^\d{0,22}$/.test(max)
  )
    where.usd = {
      gte: new Prisma.Decimal(min || 0).minus("0.5").div(data.rate),
      lt: max ? new Prisma.Decimal(max).plus("0.5").div(data.rate) : undefined,
    };
  const [items, count] = await Promise.all([
    db.product.findMany({
      where,
      orderBy:
        sort === "low" || sort === "high"
          ? [
              { usd: { sort: sort === "low" ? "asc" : "desc", nulls: "last" } },
              { slug: "asc" },
            ]
          : [{ updatedAt: "desc" }, { slug: "asc" }],
      skip: (page - 1) * 16,
      take: 16,
    }),
    db.product.count({ where }),
  ]);
  const url = (n: number) =>
    "?" +
    new URLSearchParams({
      ...Object.fromEntries(Object.keys(s).map((k) => [k, param(s[k])])),
      page: String(n),
    });
  return (
    <Page
      title={q ? "نتایج جستجو برای «" + q + "»" : selected?.name || "محصولات"}
    >
      <SearchBox key={"search-" + q} initial={q} />
      <div className="actions">
        {cats
          .filter((c) => !c.parentId)
          .map((c) => (
            <Link
              className={"pill " + (c.slug === category ? "selected" : "")}
              href={"/products?category=" + c.slug}
              key={c.slug}
            >
              {c.name}
            </Link>
          ))}
      </div>
      <form key={"filters-" + category + q + brand} className="panel actions">
        <input name="q" type="hidden" value={q} />
        <label>
          دسته
          <select name="category" defaultValue={category}>
            <option value="">همه</option>
            {cats.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          برند
          <select name="brand" defaultValue={brand}>
            <option value="">همه</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        {data.rate && (
          <>
            {["min", "max"].map((v, i) => (
              <label key={v}>
                {i ? "تا" : "از"} (تومان)
                <input
                  name={v}
                  defaultValue={param(s[v])}
                  type="number"
                  min="0"
                />
              </label>
            ))}
          </>
        )}
        {Object.keys(fields).length > 0 && (
          <>
            <label>
              ویژگی
              <select name="spec" defaultValue={spec}>
                {Object.entries(fields).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              مقدار
              <input name="value" defaultValue={param(s.value)} />
            </label>
            <label>
              نوع فیلتر
              <select name="operator" defaultValue={operator}>
                <option value="">شامل متن</option>
                <option value="min">حداقل عددی</option>
                <option value="max">حداکثر عددی</option>
              </select>
            </label>
          </>
        )}
        <label>
          ترتیب
          <select name="sort" defaultValue={sort}>
            <option value="">جدیدترین</option>
            <option value="low">ارزان‌ترین</option>
            <option value="high">گران‌ترین</option>
          </select>
        </label>
        <button className="primary">اعمال فیلتر</button>
        <Link className="link" href="/products">
          پاک کردن
        </Link>
      </form>
      <Demo data={data} />
      <Cards items={items} data={data} />
      {!count && (
        <p>با تغییر عبارت جستجو یا برداشتن فیلترها دوباره تلاش کنید.</p>
      )}
      <div className="actions">
        {page > 1 && (
          <Link className="pill" href={url(page - 1)}>
            قبلی
          </Link>
        )}
        {count > page * 16 && (
          <Link className="pill" href={url(page + 1)}>
            بعدی
          </Link>
        )}
      </div>
      {other && (
        <>
          <div className="actions">
            {other.cats.map((c) => (
              <Link
                className="pill"
                key={c.slug}
                href={"/products?category=" + c.slug}
              >
                {c.name}
              </Link>
            ))}
            {other.brands.map((b) => (
              <Link
                className="pill"
                key={b.id}
                href={"/products?brand=" + b.id}
              >
                {b.name}
              </Link>
            ))}
          </div>
          {!!other.articles.length && <Title>مقاله‌ها</Title>}
          {other.articles.map((a) => (
            <Story key={a.slug} a={a} />
          ))}
          {!!other.sets.length && <Title>سیستم‌ها</Title>}
          {other.sets.map((b) => (
            <BuildCard key={b.id} s={b} data={data} />
          ))}
          {!!other.listings.length && <Title>سیستم‌های کاربران</Title>}
          {other.listings.map((l) => (
            <Link
              className="panel row"
              key={l.id}
              href={"/community?listing=" + l.id}
            >
              {l.title}
            </Link>
          ))}
        </>
      )}
    </Page>
  );
}
