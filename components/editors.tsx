import type { ReactNode } from "react";
import { administer } from "@/lib/studio";
import { db, setItems } from "@/lib/db";
import { profiles } from "@/lib/rules";
import { ProductFields, StudioSubmit } from "./product-fields";
import { specLabels } from "@/lib/catalog";
import Image from "next/image";
import { productFilter, pageWindow } from "@/lib/pages";
export function Input({
  name,
  label,
  value = "",
  long = false,
  optional = false,
}: {
  name: string;
  label: string;
  value?: string | null;
  long?: boolean;
  optional?: boolean;
}) {
  return (
    <label>
      {label}
      {long ? (
        <textarea
          dir="auto"
          name={name}
          defaultValue={value || ""}
          required={!optional}
        />
      ) : (
        <input
          name={name}
          defaultValue={value || ""}
          dir="auto"
          required={!optional}
        />
      )}
    </label>
  );
}
type Opt = { id: string; name: string };
export function Select({
  name,
  label,
  options,
  value,
  optional,
}: {
  name: string;
  label: string;
  options: Opt[];
  value?: string | null;
  optional?: boolean;
}) {
  return (
    <label>
      {label}
      <select name={name} defaultValue={value || ""} required={!optional}>
        <option value="">انتخاب کنید</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Edit({
  op,
  id,
  children,
  confirm = false,
}: {
  op: string;
  id?: string;
  children: ReactNode;
  confirm?: boolean;
}) {
  return (
    <form action={administer}>
      <input type="hidden" name="op" value={op} />
      <input type="hidden" name="id" value={id || ""} />
      {children}
      {confirm && (
        <label>
          <input name="confirm" required type="checkbox" /> تغییرات را تأیید
          می‌کنم
        </label>
      )}
      <StudioSubmit />
    </form>
  );
}
function Status({
  value = "DRAFT",
  product = false,
}: {
  value?: string;
  product?: boolean;
}) {
  return (
    <Select
      name="status"
      value={value}
      label="وضعیت"
      options={[
        { id: "DRAFT", name: "پیش‌نویس" },
        { id: "PUBLISHED", name: "منتشرشده" },
        { id: "ARCHIVED", name: "بایگانی" },
        ...(product
          ? [
              { id: "INCOMPLETE", name: "ناقص" },
              { id: "UNAVAILABLE", name: "ناموجود" },
            ]
          : []),
      ]}
    />
  );
}
function Slug({ value }: { value?: string }) {
  return (
    <label>
      شناسه لاتین ثابت
      <input
        name="slug"
        dir="ltr"
        readOnly={!!value}
        required
        defaultValue={value}
        pattern="[a-z0-9][a-z0-9\-]{0,89}"
      />
    </label>
  );
}
function FileInput({ multiple = false }: { multiple?: boolean }) {
  return (
    <>
      <label>
        {multiple ? "تا ۶ تصویر" : "تصویر"} (PNG، JPEG یا WebP، مجموعاً تا ۳
        مگابایت)
        <input
          type="file"
          multiple={multiple}
          name="file"
          accept="image/png,image/jpeg,image/webp"
        />
      </label>
      <label>
        <input type="checkbox" name="clear" /> پاک کردن تصاویر قبلی
      </label>
    </>
  );
}
export async function Editor({
  op,
  id,
  search,
  page,
}: {
  op: string;
  id: string;
  search: string;
  page: number;
}) {
  const { size, query } = pageWindow(String(page));
  const title = { contains: search, mode: "insensitive" as const };
  const cats = await db.category.findMany({ orderBy: { name: "asc" } });
  const options = cats.map((c) => ({ name: c.name, id: c.slug }));
  const brands = await db.brand.findMany({ orderBy: { name: "asc" } });
  const p =
    op === "products" && id
      ? await db.product.findUnique({ where: { slug: id } })
      : null;
  const c = cats.find((c) => c.slug === id);
  const a =
    op === "articles" && id
      ? await db.article.findUnique({
          where: { slug: id },
          include: { products: { select: { slug: true } } },
        })
      : null;
  const b =
    op === "builds" && id
      ? await db.selection.findFirst({
          where: { id, ownerId: null, kind: "BUILD" },
          include: setItems,
        })
      : null;
  const pick =
    op === "picks" && id ? await db.pick.findUnique({ where: { id } }) : null;
  const builds = ["picks", "builds"].includes(op)
    ? await db.selection.findMany({
        where: { ownerId: null, kind: "BUILD", title },
        select: { id: true, title: true, status: true },
        orderBy: { id: "asc" },
        ...query,
      })
    : [];
  const products = ["products", "builds", "articles", "picks"].includes(op)
    ? await db.product.findMany({
        where: productFilter(search),
        ...query,
        select: { slug: true, name: true, status: true },
        orderBy: [{ name: "asc" }, { slug: "asc" }],
      })
    : [];
  if (pick?.productId && !products.some((p) => p.slug === pick.productId))
    products.unshift(
      await db.product.findUniqueOrThrow({
        where: { slug: pick.productId },
        select: { slug: true, name: true, status: true },
      }),
    );
  if (pick?.buildId && !builds.some((b) => b.id === pick.buildId))
    builds.unshift(
      await db.selection.findFirstOrThrow({
        where: { id: pick.buildId, ownerId: null, kind: "BUILD" },
        select: { id: true, title: true, status: true },
      }),
    );
  const items =
    op === "brands"
      ? brands
      : op === "categories"
        ? options
        : op === "articles"
          ? (
              await db.article.findMany({
                where: { title },
                select: { slug: true, title: true, status: true },
                orderBy: { slug: "asc" },
                ...query,
              })
            ).map((a) => ({
              id: a.slug,
              name: a.title + " · " + a.status,
            }))
          : op === "picks"
            ? (
                await db.pick.findMany({
                  where: { title },
                  select: { id: true, title: true, status: true },
                  orderBy: { id: "asc" },
                  ...query,
                })
              ).map((p) => ({
                id: p.id,
                name: p.title + " · " + p.status,
              }))
            : op === "builds"
              ? builds.map((b) => ({
                  id: b.id,
                  name: b.title + " · " + b.status,
                }))
              : products.map((p) => ({
                  id: p.slug,
                  name: p.name + " · " + p.status,
                }));
  const paged = !["brands", "categories"].includes(op);
  const to = (n: number) =>
    "/studio?" + new URLSearchParams({ tab: op, id, search, page: String(n) });
  return (
    <div className="split">
      <div className="panel">
        <h2>{id ? "ویرایش" : "افزودن"}</h2>
        <Edit key={op + id} op={op} id={id} confirm={!!id}>
          {["categories", "products", "articles"].includes(op) && (
            <Slug value={id} />
          )}
          {op === "brands" && (
            <Input
              name="name"
              label="نام برند"
              value={brands.find((b) => b.id === id)?.name}
            />
          )}
          {op === "categories" && (
            <>
              <Input name="name" label="نام دسته" value={c?.name} />
              <Select
                name="parentId"
                label="دسته مادر"
                options={options.filter((o) => o.id !== id)}
                value={c?.parentId}
                optional
              />
              <Input
                name="fields"
                label="کلید و عنوان ویژگی‌ها در قالب JSON"
                long
                value={JSON.stringify(
                  c?.fields || { usage: "کاربری" },
                  null,
                  2,
                )}
              />
            </>
          )}
          {op === "products" && (
            <>
              <Input name="name" label="نام محصول" value={p?.name} />
              <Input name="model" label="مدل" value={p?.model} />
              <Select
                label="برند"
                name="brandId"
                options={brands}
                value={p?.brandId}
              />
              <ProductFields
                categories={cats.map((c) => ({
                  id: c.slug,
                  name: c.name,
                  fields: specLabels(c.fields),
                }))}
                initial={p?.categoryId}
                specs={specLabels(p?.specs || {})}
              />
              <Input label="خلاصه" name="summary" value={p?.summary} />
              <Input
                name="body"
                long
                label="شرح محصول"
                value={p?.body}
                optional
              />
              {p?.images.map((url, i) => (
                <label key={url}>
                  <Image
                    unoptimized
                    alt={"تصویر " + (i + 1)}
                    src={url}
                    width={96}
                    height={80}
                  />
                  <input type="checkbox" name="removeImage" value={url} /> حذف
                  تصویر
                </label>
              ))}
              <small>قیمت دلاری را در زبانه قیمت‌ها ثبت کنید.</small>
            </>
          )}
          {["articles", "builds", "picks"].includes(op) && (
            <Input
              name="title"
              label="عنوان"
              value={a?.title || b?.title || pick?.title}
            />
          )}
          {op === "articles" && (
            <>
              <Input name="category" label="نوع مقاله" value={a?.category} />
              <Input
                name="tags"
                label="برچسب‌ها با ویرگول انگلیسی"
                value={a?.tags.join(",")}
                optional
              />
              <Input
                name="body"
                label="متن مقاله با Markdown"
                value={a?.body}
                long
              />
            </>
          )}
          {["articles", "products"].includes(op) && (
            <>
              <Input
                name="seo"
                label="توضیحات جستجو"
                value={a?.seo || p?.seo}
                optional
              />
              <FileInput multiple={op === "products"} />
            </>
          )}
          {op === "builds" && (
            <>
              <Select
                name="profile"
                label="کاربری"
                options={profiles.map((v) => ({ id: v, name: v }))}
                value={b?.profile}
              />
              <Input
                long
                name="notes"
                label="توضیحات و دلیل ارزش خرید"
                value={b?.notes}
              />
              <Input
                name="budget"
                label="بازه بودجه"
                value={b?.budget}
                optional
              />
              <Input
                name="strengths"
                label="مزایا"
                value={b?.strengths}
                long
                optional
              />
              <Input
                name="limits"
                label="محدودیت‌ها"
                value={b?.limits}
                long
                optional
              />
              <Input
                name="alternatives"
                label="جایگزین‌ها"
                value={b?.alternatives}
                optional
              />
              <Input
                name="performance"
                label="برآورد مستند عملکرد و محدودیت‌های آن"
                value={b?.performance}
                long
                optional
              />
              <Input
                name="source"
                label="منبع HTTPS (برای ثبت برآورد الزامی است)"
                value={b?.source}
                optional
              />
            </>
          )}
          {["builds", "articles"].includes(op) && (
            <>
              <Input
                name="products"
                label="شناسه محصولات با ویرگول انگلیسی"
                value={
                  a?.products.map((p) => p.slug).join(",") ||
                  b?.items.map((i) => i.productId).join(",")
                }
                optional={op === "articles"}
              />
              <details>
                <summary>فهرست شناسه‌ها</summary>
                {products.map((p) => (
                  <p key={p.slug}>
                    {p.name} · {p.slug}
                  </p>
                ))}
              </details>
            </>
          )}
          {op === "picks" && (
            <>
              <p>فقط یکی از محصول یا سیستم را انتخاب کنید.</p>
              <Select
                optional
                name="productId"
                label="محصول"
                options={products.map((p) => ({ id: p.slug, name: p.name }))}
                value={pick?.productId}
              />
              <Select
                optional
                name="buildId"
                label="سیستم"
                options={builds.map((b) => ({ id: b.id, name: b.title }))}
                value={pick?.buildId}
              />
              <Input name="audience" label="مخاطب" value={pick?.audience} />
              <Input name="budget" label="بودجه" value={pick?.budget} />
              <Input
                long
                name="reason"
                label="مزایا و دلیل انتخاب"
                value={pick?.reason}
              />
              <Input name="limits" label="محدودیت‌ها" value={pick?.limits} />
              <Input
                name="alternatives"
                label="جایگزین‌ها"
                value={pick?.alternatives}
              />
            </>
          )}
          {!["brands", "categories"].includes(op) && (
            <Status
              product={op === "products"}
              value={p?.status || a?.status || b?.status || pick?.status}
            />
          )}
        </Edit>
      </div>
      <div className="panel">
        <a className="primary" href={"/studio?tab=" + op}>
          افزودن مورد جدید
        </a>
        {paged && (
          <>
            <form className="actions">
              <input type="hidden" name="tab" value={op} />
              <input type="hidden" name="id" value={id} />
              <label>
                جستجوی فهرست و گزینه‌ها
                <input name="search" defaultValue={search} />
              </label>
              <button className="pill">جستجو</button>
            </form>
            <small>پیش از جستجو تغییرات را ذخیره کنید.</small>
            <div className="actions">
              {page > 1 && (
                <a className="pill" href={to(page - 1)}>
                  صفحه قبل
                </a>
              )}
              {Math.max(items.length, products.length, builds.length) >
                size && (
                <a className="pill" href={to(page + 1)}>
                  صفحه بعد
                </a>
              )}
            </div>
          </>
        )}
        {items.slice(0, paged ? size : undefined).map((i) => (
          <a
            className="row panel"
            key={i.id}
            href={"/studio?tab=" + op + "&id=" + i.id}
          >
            {i.name}
          </a>
        ))}
      </div>
    </div>
  );
}
