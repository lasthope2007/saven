import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Heart } from "lucide-react";
import type { Product, Selection, Article } from "@prisma/client";
import { date, price, totals } from "@/lib/money";
import { saveProduct } from "@/lib/actions";
import {
  catalogOnly,
  db,
  setItems,
  publicSet,
  published,
  demoMode,
} from "@/lib/db";
import { current } from "@/lib/auth";
import { featuredPair } from "@/lib/discovery";
import { part } from "@/lib/catalog";
import { evaluateBuild, buildLabel } from "@/lib/rules";
export function Title({
  children,
  href,
}: {
  children: React.ReactNode;
  href?: string;
}) {
  return (
    <div className="section-title">
      <h2>{children}</h2>
      {href && (
        <Link className="pill" href={href}>
          مشاهده همه <ArrowLeft size={16} />
        </Link>
      )}
    </div>
  );
}
export function Page({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="page">
      <div className="crumb">
        <Link href="/">خانه</Link> / {title}
      </div>
      <h1>{title}</h1>
      {children}
    </div>
  );
}
export function Empty({
  children = "هنوز موردی ثبت نشده است.",
}: {
  children?: React.ReactNode;
}) {
  return <p className="empty panel">{children}</p>;
}
export function Notice({ id }: { id: string }) {
  const messages: Record<string, string> = {
    limit: "تعداد درخواست‌ها زیاد است. یک ساعت دیگر تلاش کنید.",
    image:
      "نوع، تعداد و حجم تصویرها را بررسی کنید. مجموع حجم فایل‌ها باید حداکثر ۳ مگابایت باشد.",
    specs: "ویژگی‌های محصول را با فیلدهای دسته تطبیق دهید.",
    incompatible:
      "قطعات انتخابی ناسازگارند. پیش از انتشار، سیستم را در ابزار اسمبل بررسی کنید.",
    duplicate: "این شناسه یا نام قبلاً ثبت شده است.",
    saved: "تغییرات ذخیره شد.",
    error: "درخواست انجام نشد. اطلاعات، مجوز و موارد تکراری را بررسی کنید.",
    denied: "شما به این بخش دسترسی ندارید.",
    comparison:
      "دو شناسه متفاوت و منتشرشده از یک دسته را با ویرگول انگلیسی و بدون فاصله بنویسید.",
    reauth:
      "برای این تغییر از حساب خارج شوید، دوباره وارد شوید و درخواست را تکرار کنید.",
    rate: "ابتدا نرخ دلار را ثبت کنید.",
    pending: "سیستم شما در انتظار بررسی است.",
    sent: "درخواست ثبت شد.",
  };
  return messages[id] ? (
    <p role="status" className="panel">
      {messages[id]}
    </p>
  ) : null;
}
export function Art({
  src,
  alt = "",
  size = 300,
}: {
  src?: string;
  alt?: string;
  size?: number;
}) {
  return (
    <Image
      unoptimized
      src={src || "/whale.svg"}
      width={size}
      height={size}
      alt={alt}
      className="art"
    />
  );
}
export async function context() {
  const user = await current();
  const [rate, saved, demo, currency] = await Promise.all([
    db.exchangeRate.findFirst({ orderBy: { id: "desc" } }),
    user
      ? db.saved.findMany({
          where: { userId: user.id },
          select: { productId: true },
        })
      : [],
    demoMode(),
    db.setting.findUnique({ where: { key: "currency" } }),
  ]);
  return {
    rate: rate?.amount.toString() || "",
    saved: saved.map((s) => s.productId),
    demo: !!demo,
    both: currency?.value === "both",
  };
}
export type Context = Awaited<ReturnType<typeof context>>;
export function Demo({ data }: { data: Context }) {
  return data.demo ? (
    <small className="demo">اطلاعات و قیمت‌ها آزمایشی‌اند</small>
  ) : null;
}
export function Save({ p, data }: { p: Product; data: Context }) {
  if (catalogOnly) return null;
  const active = data.saved.includes(p.slug);
  return (
    <form action={saveProduct}>
      <input type="hidden" name="slug" value={p.slug} />
      <input type="hidden" name="active" value={String(active)} />
      <button
        className="heart"
        aria-label={active ? "حذف از ذخیره‌شده‌ها" : "ذخیره محصول"}
        aria-pressed={active}
      >
        <Heart fill={active ? "currentColor" : "none"} />
      </button>
    </form>
  );
}
export function Card({
  p,
  data,
  badge,
  index = 0,
}: {
  p: Product;
  data: Context;
  badge?: string;
  index?: number;
}) {
  return (
    <article className="card glass">
      <Save p={p} data={data} />
      {badge && <span className={"badge b" + (index % 4)}>{badge}</span>}
      <Link href={"/products/" + p.slug}>
        <Art src={p.images[0]} alt={p.name} />
        <h3 dir="auto">{p.name}</h3>
        <p>{p.summary}</p>
        <strong>
          {p.status === "UNAVAILABLE" ? "ناموجود" : price(p.usd, data.rate)}
        </strong>
        {data.both && data.rate && p.usd && p.status !== "UNAVAILABLE" && (
          <small className="block" dir="ltr">
            USD {p.usd.toString()}
          </small>
        )}
      </Link>
    </article>
  );
}
export function Cards({ items, data }: { items: Product[]; data: Context }) {
  return items.length ? (
    <div className="gridcards">
      {items.map((p) => (
        <Card p={p} key={p.slug} data={data} />
      ))}
    </div>
  ) : (
    <Empty />
  );
}
export function setLink(s: Selection & { items: { productId: string }[] }) {
  return (
    (s.kind === "BUILD" ? "/builder" : "/compare") +
    "?ids=" +
    s.items.map((i) => i.productId).join(",") +
    "&profile=" +
    encodeURIComponent(s.profile)
  );
}
export function BuildCard({
  s,
  data,
}: {
  s: Selection & { items: { productId: string; product: Product }[] };
  data: Context;
}) {
  const review = evaluateBuild(s.items.map((i) => part(i.product)));
  return (
    <Link className="panel row" href={setLink(s)}>
      <Art
        src={
          s.items.find((i) => i.product.categoryId === "case")?.product
            .images[0]
        }
      />
      <div>
        <small>انتخاب تحریریه · {s.profile}</small>
        <h3>{s.title}</h3>
        <p className={review.status}>{buildLabel(review)}</p>
        <p>{s.notes}</p>
        {s.budget && <p>بودجه · {s.budget}</p>}
        {s.strengths && <p>مزایا · {s.strengths}</p>}
        {s.limits && <p>محدودیت‌ها · {s.limits}</p>}
        {s.alternatives && <p>جایگزین‌ها · {s.alternatives}</p>}
        {s.performance && s.source && (
          <p>
            برآورد عملکرد · {s.performance} <bdi>{s.source}</bdi>
          </p>
        )}
        <p>{s.items.map((i) => i.product.model).join(" • ")}</p>
        <strong>
          {totals(
            s.items.map((i) => i.product),
            data.rate,
          )}
        </strong>
      </div>
    </Link>
  );
}
export function Story({ a }: { a: Article }) {
  return (
    <Link className="panel row" href={"/articles/" + a.slug}>
      <Art src={a.image || undefined} />
      <div>
        <small>
          {a.category} · {date(a.updatedAt)}
        </small>
        <h3>{a.title}</h3>
      </div>
    </Link>
  );
}
export async function Editorial({ data }: { data: Context }) {
  const [recent, articles, phones, lists, prices, curations, featured] =
    await Promise.all([
      db.selection.findMany({
        where: publicSet,
        include: setItems,
        orderBy: { updatedAt: "desc" },
        take: 2,
      }),
      db.article.findMany({
        where: { status: "PUBLISHED" },
        orderBy: { updatedAt: "desc" },
        take: 2,
      }),
      db.category.findMany({
        where: { products: { some: published } },
        include: { products: { where: published, take: 2 } },
        take: 30,
      }),
      catalogOnly
        ? []
        : db.listing.findMany({ where: { status: "APPROVED" }, take: 2 }),
      db.product.findMany({
        where: { ...published, usd: { not: null } },
        orderBy: { updatedAt: "desc" },
        include: { history: { orderBy: { id: "desc" }, take: 2 } },
        take: 3,
      }),
      db.pick.findMany({
        where: { status: "PUBLISHED", build: publicSet },
        include: { build: { include: setItems } },
        orderBy: { updatedAt: "desc" },
        take: 2,
      }),
      db.setting.findUnique({ where: { key: "featuredComparison" } }),
    ]);
  const builds = Array.from(
    new Map(
      [...curations.flatMap((p) => (p.build ? [p.build] : [])), ...recent].map(
        (b) => [b.id, b],
      ),
    ).values(),
  ).slice(0, 2);
  const text = featured?.value || "";
  const candidates = text
    ? await db.product.findMany({
        where: { ...published, slug: { in: text.split(",") } },
      })
    : [];
  const ids = featuredPair(text, candidates);
  const pairs = phones
    .map((c) => c.products)
    .filter((p) => p.length === 2 && !p.every((i) => ids.includes(i.slug)));
  if (ids.length)
    pairs.unshift(ids.map((id) => candidates.find((p) => p.slug === id)!));
  return (
    <div className="split">
      <section>
        <Title href="/compare">مقایسه‌های پیشنهادی</Title>
        {!pairs.length && <Empty />}
        {pairs.slice(0, 3).map(([a, b]) => (
          <Link
            className="panel row vs"
            key={a.slug + "," + b.slug}
            href={"/compare?ids=" + a.slug + "," + b.slug}
          >
            <Art src={a.images[0]} />
            {a.name} <strong>VS</strong> {b.name}
            <Art src={b.images[0]} />
          </Link>
        ))}
      </section>
      <section>
        <Title href="/prices">آخرین قیمت‌ها</Title>
        {prices.length ? (
          prices.map((p) => (
            <Link
              className="panel row"
              key={p.slug}
              href={"/prices?product=" + p.slug}
            >
              <b dir="auto">{p.name}</b>
              <strong className="mr-auto">
                {price(p.usd, data.rate)}{" "}
                {p.history.length > 1 &&
                  ["↓", "–", "↑"][
                    1 + p.history[0].toman.comparedTo(p.history[1].toman)
                  ]}
              </strong>
            </Link>
          ))
        ) : (
          <Empty />
        )}
      </section>
      <section>
        <Title href="/builds">سیستم‌های آماده</Title>
        {builds.length ? (
          builds.map((s) => <BuildCard key={s.id} s={s} data={data} />)
        ) : (
          <Empty />
        )}
      </section>
      <section>
        <Title href="/articles">تحلیل و بررسی</Title>
        {articles.length ? (
          articles.map((a) => <Story key={a.slug} a={a} />)
        ) : (
          <Empty />
        )}
      </section>
      {!catalogOnly && (
        <section>
          <Title href="/community">سیستم‌های کاربران</Title>
          {lists.length ? (
            lists.map((l) => (
              <Link
                className="panel row"
                href={"/community?listing=" + l.id}
                key={l.id}
              >
                {l.title}
              </Link>
            ))
          ) : (
            <Empty>
              هنوز سیستمی منتشر نشده است.{" "}
              <Link href="/account#listing">معرفی سیستم من</Link>
            </Empty>
          )}
        </section>
      )}
    </div>
  );
}
