import Link from "next/link";
import { notFound } from "next/navigation";
import {
  catalogOnly,
  db,
  param,
  publicPick,
  publicSet,
  setItems,
  type Query,
} from "@/lib/db";
import {
  Title,
  Page,
  Demo,
  context,
  Empty,
  Card,
  BuildCard,
  Story,
  Art,
} from "@/components/ui";
import { date, fa, toman } from "@/lib/money";
import { match, profiles, recommend, evaluateBuild } from "@/lib/rules";
import { part } from "@/lib/catalog";
import { personal } from "@/lib/actions";
import { pageWindow } from "@/lib/pages";
import { canonical } from "@/lib/discovery";
import { rank, metricLabels } from "@/lib/metrics";
const titles: Record<string, string> = {
  builds: "سیستم‌های آماده",
  picks: "پیشنهادهای روز",
  articles: "تحلیل و بررسی",
  advisor: "دستیار انتخاب",
  community: "سیستم‌های کاربران",
  about: "درباره ساون",
  terms: "شرایط استفاده",
  privacy: "حریم خصوصی",
  contact: "تماس با ساون",
};
type Props = { params: Promise<{ section: string }>; searchParams: Query };
export async function generateMetadata({ params, searchParams }: Props) {
  const { section } = await params;
  const q = await searchParams;
  return {
    title: titles[section],
    alternates: {
      canonical: canonical(
        "/" + section,
        ["community", "builds", "articles", "picks"].includes(section)
          ? param(q.page)
          : "",
      ),
    },
    ...(q.listing ? { robots: { index: false } } : {}),
  };
}
export default async function Section({ params, searchParams }: Props) {
  const { section } = await params;
  if (
    (catalogOnly && ["community", "contact"].includes(section)) ||
    !Object.hasOwn(titles, section)
  )
    notFound();
  const data = await context();
  const q = await searchParams;
  const { query, page, size } = pageWindow(param(q.page));
  function windowRows<T>(rows: T[]) {
    return {
      items: rows.slice(0, size),
      pager: (
        <div className="actions">
          {page > 1 && (
            <Link className="pill" href={"?page=" + (page - 1)}>
              صفحه قبل
            </Link>
          )}
          {rows.length > size && (
            <Link className="pill" href={"?page=" + (page + 1)}>
              صفحه بعد
            </Link>
          )}
        </div>
      ),
    };
  }
  const contact =
    section === "contact"
      ? (await db.setting.findUnique({ where: { key: "contact" } }))?.value
      : null;
  const info: Record<string, string> = {
    about:
      "ساون برای مقایسه محصولات دیجیتال و انتخاب قطعات کامپیوتر طراحی شده است. قیمت‌های دلاری و نرخ تبدیل را تحریریه به‌صورت دستی ثبت می‌کند. قیمت نهایی فروشندگان ممکن است متفاوت باشد.",
    privacy:
      "نام و ایمیل برای مدیریت حساب و کوکی نشست برای ورود استفاده می‌شوند. ذخیره‌های حساب خصوصی‌اند. مشخصات سیستم، تصویر، شهر و راه ارتباطی پس از تأیید عمومی می‌شوند. می‌توانید سیستم یا ذخیره‌های خود را از حساب حذف کنید.",
    terms:
      "ساون تنها مشخصات و آگهی‌های تأییدشده را نمایش می‌دهد. مسئولیت بررسی مشخصات، تماس و هرگونه معامله خارج از ساون با طرفین است. از انتشار اطلاعات شخصی دیگران و محتوای گمراه‌کننده خودداری کنید.",
    contact:
      contact ||
      "هنوز راه تماس عمومی ثبت نشده است. برای گزارش یک آگهی از گزینه گزارش در صفحه سیستم‌های کاربران استفاده کنید.",
  };
  if (catalogOnly) {
    info.privacy =
      "برای مرور محصولات نیازی به حساب کاربری ندارید. انتخاب حالت روشن یا تیره در مرورگر شما ذخیره می‌شود. برای محدود کردن تعداد جستجوها، ساون از شناسه کوتاه‌شده به‌جای نشانی شبکه شما استفاده می‌کند.";
    info.terms =
      "ساون مرجعی برای بررسی مشخصات و مقایسه محصولات دیجیتال است. قیمت‌های نمایش‌داده‌شده جنبه اطلاع‌رسانی دارند و ممکن است تغییر کنند.";
  }
  if (info[section])
    return (
      <Page title={titles[section]}>
        <p className="panel prose">{info[section]}</p>
      </Page>
    );
  const content = async () => {
    if (section === "articles") {
      const { items: rows, pager } = windowRows(
        await db.article.findMany({
          ...query,
          where: { status: "PUBLISHED" },
          orderBy: [{ updatedAt: "desc" }, { slug: "asc" }],
        }),
      );
      return (
        <>
          {rows.length ? (
            rows.map((a) => <Story key={a.slug} a={a} />)
          ) : (
            <Empty />
          )}
          {pager}
        </>
      );
    }
    if (section === "picks") {
      const { items: picks, pager } = windowRows(
        await db.pick.findMany({
          ...query,
          where: publicPick,
          include: { product: true, build: { include: setItems } },
          orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        }),
      );
      return (
        <>
          {picks.length ? (
            picks.map((p) => (
              <div key={p.id} className="split panel">
                {p.product ? (
                  <Card p={p.product} data={data} badge={p.title} />
                ) : (
                  p.build && <BuildCard s={p.build} data={data} />
                )}
                <div>
                  <Title>{p.title}</Title>
                  <strong>
                    برای {p.audience} · {p.budget}
                  </strong>
                  <p>{p.reason}</p>
                  <h3>محدودیت‌ها</h3>
                  <p>{p.limits}</p>
                  <h3>جایگزین‌ها</h3>
                  <p>{p.alternatives}</p>
                  <small>بازبینی در {date(p.updatedAt)}</small>
                </div>
              </div>
            ))
          ) : (
            <Empty />
          )}
          {pager}
        </>
      );
    }
    if (section === "community") {
      const focus = param(q.listing);
      const { items: listings, pager } = windowRows(
        await db.listing.findMany({
          ...query,
          where: { status: "APPROVED", id: focus || undefined },
          orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        }),
      );
      return (
        <>
          <p className="panel">{info.terms}</p>
          {focus && (
            <Link className="pill" href="/community">
              همه آگهی‌ها
            </Link>
          )}
          <Link className="primary" href="/account#listing">
            معرفی سیستم من
          </Link>
          {!listings.length && <Empty />}
          {listings.map((l) => (
            <article className="panel" key={l.id} id={l.id}>
              <h2>{l.title}</h2>
              <p>
                {l.city} ·{" "}
                {l.price
                  ? fa(l.price.toString()) + " تومان"
                  : "قیمت اعلام نشده"}
              </p>
              {l.images.map((url) => (
                <Art key={url} src={url} />
              ))}
              <p>{l.description}</p>
              <p className="whitespace-pre-line">{l.parts}</p>
              <a
                className="pill"
                rel="noreferrer nofollow ugc"
                href={l.contact}
              >
                تماس خارج از ساون
              </a>
              <details>
                <summary>گزارش آگهی</summary>
                <form action={personal}>
                  <input type="hidden" name="id" value={l.id} />
                  <label>
                    دلیل گزارش
                    <input
                      name="reason"
                      minLength={2}
                      maxLength={500}
                      required
                    />
                  </label>
                  <button name="action" value="report" className="primary">
                    ارسال گزارش
                  </button>
                </form>
              </details>
            </article>
          ))}
          {pager}
        </>
      );
    }
    const sets =
      section === "builds" || param(q.category) === "build"
        ? await db.selection.findMany({
            where: {
              ...publicSet,
              ...(section === "builds" ? {} : { profile: param(q.profile) }),
            },
            ...(section === "builds" ? query : {}),
            orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
            include: setItems,
          })
        : [];
    if (section === "builds") {
      const { items, pager } = windowRows(sets);
      return (
        <>
          {items.length ? (
            items.map((s) => <BuildCard key={s.id} s={s} data={data} />)
          ) : (
            <Empty />
          )}
          {pager}
        </>
      );
    }
    const category = param(q.category),
      profile = param(q.profile),
      need = param(q.need),
      budget = /^\d{1,22}$/.test(param(q.budget))
        ? BigInt(param(q.budget))
        : 0n;
    const cats = await db.category.findMany({
      where: { products: { some: { status: "PUBLISHED" } } },
    });
    const products =
      budget && category !== "build"
        ? await db.product.findMany({
            where: {
              categoryId: category,
              status: "PUBLISHED",
              usd: { not: null },
            },
            orderBy: { usd: "asc" },
          })
        : [];
    const found = recommend(
      products.map(part),
      profile,
      budget,
      data.rate,
      need,
    );
    const priority = param(q.priority);
    const ranked = rank(found, budget, data.rate, priority);
    const bySlug = new Map(products.map((p) => [p.slug, p]));
    const fits = sets.filter(
      (s) =>
        category === "build" &&
        data.rate &&
        s.profile === profile &&
        evaluateBuild(s.items.map((i) => part(i.product))).eligible &&
        s.items.every(
          (i) => i.product.usd && i.product.status === "PUBLISHED",
        ) &&
        match(
          s.notes + " " + s.items.map((i) => i.product.name).join(" "),
          need,
        ) &&
        s.items.reduce(
          (v, i) => v + toman(i.product.usd!.toString(), data.rate),
          0n,
        ) <= budget,
    );
    return (
      <>
        <form className="panel fields">
          <label>
            دسته
            <select name="category" defaultValue={category}>
              {cats.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
              <option value="build">سیستم کامل</option>
            </select>
          </label>
          <label>
            کاربری
            <select name="profile" defaultValue={profile}>
              {profiles.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            حداکثر بودجه (تومان)
            <input
              name="budget"
              type="number"
              min="1"
              defaultValue={param(q.budget)}
              required
            />
          </label>
          <label>
            ویژگی ضروری (اختیاری)
            <input name="need" defaultValue={need} placeholder="مثلاً 16 GB" />
          </label>
          <label>
            اولویت مقایسه محصول
            <select name="priority" defaultValue={priority}>
              <option value="">وزن برابر</option>
              {Object.entries(metricLabels).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button className="primary">پیدا کردن پیشنهادها</button>
        </form>
        {budget > 0n &&
          (!found.length && !fits.length ? (
            <Empty>
              اطلاعات کافی برای پیشنهاد قابل‌اعتماد با این شرایط نداریم.
            </Empty>
          ) : (
            <>
              <p>
                این گزینه‌ها در بودجه شما هستند و کاربری «{profile}» برای آن‌ها
                ثبت شده است.{" "}
                {need && "ویژگی «" + need + "» هم در اطلاعات آن‌ها آمده است."}{" "}
                {category === "build"
                  ? "فقط سیستم‌های کامل با بررسی‌های سازگاری موفق نمایش داده می‌شوند."
                  : "برای دسته‌های دارای معیار عددی، ۶۵٪ امتیاز از نسبت مشخصات ثبت‌شده به بیشترین مقدار میان گزینه‌ها و ۳۵٪ از سهم باقی‌مانده بودجه است. معیار اولویت‌دار در صورت وجود در دسته، وزن دوبرابر دارد. اطلاعات نامشخص امتیاز نمی‌گیرد. این رتبه‌بندی آزمون عملکرد نیست."}
              </p>
              <div className="gridcards">
                {ranked
                  .slice(0, 12)
                  .map(({ p, known, total, remaining, labels }) => (
                    <div key={p.slug}>
                      <Card p={bySlug.get(p.slug)!} data={data} />
                      <p>
                        {total
                          ? "معیارهای ثبت‌شده " + fa(known) + " از " + fa(total)
                          : "بدون معیار عددی · مقایسه بودجه"}
                      </p>
                      <small>{labels.join(" · ")}</small>
                      <p>باقی‌مانده بودجه {fa(remaining)} تومان</p>
                    </div>
                  ))}
              </div>
              {fits.map((s) => (
                <BuildCard key={s.id} s={s} data={data} />
              ))}
            </>
          ))}
      </>
    );
  };
  const body = await content();
  return (
    <Page title={titles[section]}>
      <Demo data={data} />
      {body}
    </Page>
  );
}
