import { randomUUID } from "node:crypto";
import Link from "next/link";
import { SignOut } from "@/components/login";
import { requireUser, studioOnly } from "@/lib/auth";
import { db, param, type Query } from "@/lib/db";
import { Page, Notice, Empty, Art } from "@/components/ui";
import { Edit, Editor, Input, Select } from "@/components/editors";
import { Csv } from "@/components/csv";
import { productFilter } from "@/lib/pages";
export const metadata = {
  title: "SAVEN Studio",
  robots: { index: false, follow: false },
};
const tabs: Record<string, string> = {
  home: "پیشخوان",
  products: "محصولات",
  categories: "دسته‌ها",
  brands: "برندها",
  prices: "قیمت‌ها",
  csv: "ورود و خروج CSV",
  articles: "مقالات",
  picks: "پیشنهادها",
  builds: "سیستم‌ها",
  moderate: "بررسی آگهی‌ها",
  reports: "گزارش‌ها",
  users: "کاربران",
  settings: "تنظیمات",
  activity: "فعالیت‌ها",
};
export default async function Studio({
  searchParams,
}: {
  searchParams: Query;
}) {
  const u = await requireUser("moderate");
  const q = await searchParams;
  const allowed = Object.keys(tabs).filter(
    (k) => u.role === "SUPER_ADMIN" || ["moderate", "reports"].includes(k),
  );
  const tab = allowed.includes(param(q.tab)) ? param(q.tab) : allowed[0];
  const page = Math.max(1, Math.min(100000, parseInt(param(q.page)) || 1));
  const limit = 25;
  const paging = { skip: (page - 1) * limit, take: limit + 1 };
  function pager(count: number) {
    const url = (n: number) =>
      "/studio?" +
      new URLSearchParams({ tab, page: String(n), search: param(q.search) });
    return (
      <div className="actions">
        {page > 1 && (
          <Link href={url(page - 1)} className="pill">
            صفحه قبل
          </Link>
        )}
        {count > limit && (
          <Link href={url(page + 1)} className="pill">
            صفحه بعد
          </Link>
        )}
      </div>
    );
  }
  async function content() {
    if (tab === "moderate") {
      const rows = await db.listing.findMany({
        ...paging,
        where: param(q.listing) ? { id: param(q.listing) } : undefined,
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      });
      return rows.length ? (
        <>
          {rows.slice(0, limit).map((l) => (
            <div key={l.id} className="panel">
              <h3>
                {l.title} · {l.status}
              </h3>
              <p>{l.parts}</p>
              <p>{l.description}</p>
              <p>
                {l.city} · {l.price?.toString()} · {l.contact}
              </p>
              {l.images.map((i) => (
                <Art key={i} src={i} />
              ))}
              <Edit op={tab} id={l.id} confirm>
                <input
                  type="hidden"
                  name="version"
                  value={l.updatedAt.toISOString()}
                />
                <Select
                  name="state"
                  label="تصمیم"
                  options={["APPROVED", "REJECTED", "CHANGES", "ARCHIVED"].map(
                    (id, i) => ({
                      id,
                      name: ["تأیید", "رد", "درخواست اصلاح", "بایگانی"][i],
                    }),
                  )}
                />
                <Input label="پیام برای کاربر" name="feedback" optional />
              </Edit>
            </div>
          ))}
          {pager(rows.length)}
        </>
      ) : (
        <Empty />
      );
    }
    if (tab === "reports") {
      const rows = await db.report.findMany({
        ...paging,
        orderBy: { createdAt: "desc" },
        where: { resolved: false },
        include: { listing: true },
      });
      return rows.length ? (
        <>
          {rows.slice(0, limit).map((r) => (
            <div key={r.id} className="panel">
              <Edit op={tab} id={r.id} confirm>
                <p>
                  {r.listing.title} · {r.reason}
                </p>
                <Link
                  className="link"
                  href={"/studio?tab=moderate&listing=" + r.listingId}
                >
                  مدیریت آگهی
                </Link>
              </Edit>
            </div>
          ))}
          {pager(rows.length)}
        </>
      ) : (
        <Empty />
      );
    }
    if (tab === "users") {
      const filter = {
        contains: param(q.search),
        mode: "insensitive" as const,
      };
      const users = await db.user.findMany({
        where: { OR: [{ email: filter }, { name: filter }] },
        ...paging,
        orderBy: { id: "asc" },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          suspended: true,
          emailVerified: true,
        },
      });
      return (
        <>
          <form className="actions">
            <input type="hidden" name="tab" value={tab} />
            <input
              aria-label="جستجوی کاربر"
              name="search"
              defaultValue={param(q.search)}
            />
            <button className="pill">جستجو</button>
          </form>
          {users.slice(0, limit).map((a) => (
            <div key={a.id} className="panel">
              <b>
                {a.name} · {a.email} · {a.role} ·{" "}
                {a.emailVerified ? "تأیید شده" : "تأیید نشده"}
              </b>
              {u.id !== a.id && a.emailVerified && (
                <Edit op={tab} id={a.id} confirm>
                  <Select
                    label="نقش"
                    name="role"
                    options={["USER", "MODERATOR", "SUPER_ADMIN"].map((id) => ({
                      id,
                      name: id,
                    }))}
                    value={a.role}
                  />
                  <label>
                    <input
                      type="checkbox"
                      name="suspend"
                      defaultChecked={a.suspended}
                    />{" "}
                    تعلیق حساب
                  </label>
                </Edit>
              )}
            </div>
          ))}
          {pager(users.length)}
        </>
      );
    }
    if (tab === "settings") {
      const settings = Object.fromEntries(
        (await db.setting.findMany()).map((s) => [s.key, s.value]),
      );
      return (
        <div className="panel">
          <Edit op={tab}>
            <Select
              label="نمایش قیمت در کارت محصولات"
              name="currency"
              value={settings.currency || "toman"}
              options={[
                { id: "toman", name: "تومان" },
                { id: "both", name: "تومان و دلار" },
              ]}
            />
            <Input
              label="عنوان صفحه نخست"
              name="headline"
              value={settings.headline}
              optional
            />
            <Input
              label="مقایسه ویژه صفحه نخست · دو شناسه منتشرشده در یک دسته، با ویرگول انگلیسی و بدون فاصله"
              name="featuredComparison"
              value={settings.featuredComparison}
              optional
            />
            <Input
              label="راه تماس عمومی"
              name="contact"
              value={settings.contact}
              optional
            />
            <Input
              label="توضیح پیش‌فرض سئو"
              name="seo"
              value={settings.seo}
              optional
            />
          </Edit>
        </div>
      );
    }
    if (tab === "csv") return <Csv event={randomUUID()} />;
    if (tab === "prices") {
      const priced = await db.product.count({ where: { usd: { not: null } } });
      const products = await db.product.findMany({
        where: productFilter(param(q.search)),
        take: 50,
        select: { name: true, slug: true, usd: true },
        orderBy: { name: "asc" },
      });
      const latest = await db.exchangeRate.findFirst({
        orderBy: { id: "desc" },
      });
      const rates = await db.exchangeRate.findMany({
        orderBy: { id: "desc" },
        include: {
          _count: {
            select: { history: { where: { event: { action: "RATE" } } } },
          },
        },
        ...paging,
      });
      return (
        <>
          <div className="split">
            <div className="panel">
              <h2>نرخ فعلی {latest?.amount.toString() || "—"}</h2>
              <Edit op={tab} confirm>
                <input type="hidden" name="event" value={randomUUID()} />
                <Input name="rate" label="نرخ جدید دلار به تومان" />
                <p>تغییر نرخ برای {priced} محصول قیمت‌دار ثبت می‌شود.</p>
              </Edit>
            </div>
            <div className="panel">
              <form className="actions">
                <input type="hidden" name="tab" value="prices" />
                <label>
                  جستجوی محصول
                  <input name="search" defaultValue={param(q.search)} />
                </label>
                <button className="pill">جستجو</button>
                <small>حداکثر ۵۰ نتیجه</small>
              </form>
              <Edit op={tab} confirm>
                <input type="hidden" name="event" value={randomUUID()} />
                <Select
                  name="slug"
                  label="محصول و قیمت فعلی"
                  options={products.map((p) => ({
                    id: p.slug,
                    name: p.name + " · " + (p.usd?.toString() || "—"),
                  }))}
                />
                <Input name="usd" label="قیمت دلاری جدید" />
              </Edit>
            </div>
          </div>
          <h2>سوابق نرخ و محصولات متأثر</h2>
          {rates.slice(0, limit).map((r) => (
            <Link
              className="panel row"
              key={r.id}
              href={
                "/studio?tab=prices&page=" + page + "&rate=" + r.id + "#changes"
              }
            >
              {r.createdAt.toLocaleString("fa-IR")} · {r.amount.toString()}{" "}
              تومان · {r._count.history} رکورد
            </Link>
          ))}
          {pager(rates.length)}
          {param(q.rate) && (
            <div className="panel" id="changes">
              <h3>محصولات متأثر</h3>
              {(
                await db.snapshot.findMany({
                  where: {
                    rateId:
                      rates.find((r) => String(r.id) === param(q.rate))?.id ||
                      -1,
                    event: { action: "RATE" },
                  },
                })
              ).map((s) => (
                <Link
                  className="row"
                  href={"/prices?product=" + s.productId}
                  key={String(s.id)}
                >
                  {s.productId} · {s.toman.toString()}
                </Link>
              ))}
            </div>
          )}
        </>
      );
    }
    if (tab === "activity" || tab === "home") {
      const logs = await db.activity.findMany({
        orderBy: { createdAt: "desc" },
        include: { actor: { select: { name: true } } },
        ...(tab === "home" ? { skip: 0, take: 10 } : paging),
      });
      const counts =
        tab === "home"
          ? await Promise.all([
              db.product.count(),
              db.product.count({ where: { status: "PUBLISHED" } }),
              db.product.count({ where: { status: "DRAFT" } }),
              db.user.count(),
              db.listing.count({ where: { status: "PENDING" } }),
              db.listing.count({ where: { status: "APPROVED" } }),
            ])
          : [];
      const rate = await db.exchangeRate.findFirst({ orderBy: { id: "desc" } });
      const snapshots = await db.snapshot.findMany({
        include: { product: true },
        orderBy: { id: "desc" },
        take: 8,
      });
      return (
        <>
          <div className="gridcards">
            {counts.map((n, i) => (
              <div className="panel" key={i}>
                {
                  [
                    "محصولات",
                    "منتشر شده",
                    "پیش‌نویس",
                    "کاربران",
                    "در انتظار بررسی",
                    "آگهی‌های عمومی",
                  ][i]
                }
                <h2>{n.toLocaleString("fa-IR")}</h2>
              </div>
            ))}
          </div>
          <h2>نرخ دلار · {rate?.amount.toString() || "ثبت نشده"}</h2>
          {snapshots.map((s) => (
            <p key={String(s.id)}>
              {s.product.name} · {s.usd.toString()} دلار · {s.toman.toString()}{" "}
              تومان
            </p>
          ))}
          <div className="panel scroll">
            <table>
              <thead>
                <tr>
                  <th>عامل</th>
                  <th>رویداد</th>
                  <th>هدف</th>
                  <th>زمان</th>
                </tr>
              </thead>
              <tbody>
                {logs.slice(0, limit).map((l) => (
                  <tr key={l.id}>
                    <td>{l.actor?.name || "سیستم"}</td>
                    <td>{l.action}</td>
                    <td>{l.target}</td>
                    <td>{l.createdAt.toLocaleString("fa-IR")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pager(logs.length)}
          </div>
        </>
      );
    }
    return (
      <Editor op={tab} id={param(q.id)} search={param(q.search)} page={page} />
    );
  }
  return (
    <Page title="SAVEN Studio">
      {studioOnly && <SignOut />}
      <div className="actions">
        {allowed.map((k) => (
          <Link
            key={k}
            className={"pill " + (tab === k ? "selected" : "")}
            href={"/studio?tab=" + k}
          >
            {tabs[k]}
          </Link>
        ))}
      </div>
      <Notice id={param(q.notice)} />
      <h2>{tabs[tab]}</h2>
      {await content()}
    </Page>
  );
}
