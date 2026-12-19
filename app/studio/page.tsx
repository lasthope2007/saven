import { randomUUID } from "node:crypto";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db, param, type Query } from "@/lib/db";
import { Page, Notice, Empty, Art } from "@/components/ui";
import { Edit, Editor, Input, Select } from "@/components/editors";
import { Csv } from "@/components/csv";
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
  async function content() {
    if (tab === "moderate") {
      const rows = await db.listing.findMany({
        orderBy: { updatedAt: "desc" },
      });
      return rows.length ? (
        rows.map((l) => (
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
        ))
      ) : (
        <Empty />
      );
    }
    if (tab === "reports") {
      const rows = await db.report.findMany({
        where: { resolved: false },
        include: { listing: true },
      });
      return rows.length ? (
        rows.map((r) => (
          <div key={r.id} className="panel">
            <Edit op={tab} id={r.id} confirm>
              <p>
                {r.listing.title} · {r.reason}
              </p>
              <Link className="link" href="/studio?tab=moderate">
                مدیریت آگهی
              </Link>
            </Edit>
          </div>
        ))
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
        take: 100,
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
          {users.map((a) => (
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
      const products = await db.product.findMany({ orderBy: { name: "asc" } });
      const rates = await db.exchangeRate.findMany({
        orderBy: { id: "desc" },
        include: { _count: { select: { history: true } } },
        take: 50,
      });
      return (
        <>
          <div className="split">
            <div className="panel">
              <h2>نرخ فعلی {rates[0]?.amount.toString() || "—"}</h2>
              <Edit op={tab} confirm>
                <input type="hidden" name="event" value={randomUUID()} />
                <Input name="rate" label="نرخ جدید دلار به تومان" />
                <p>
                  تغییر نرخ برای {products.filter((p) => p.usd).length} محصول
                  قیمت‌دار ثبت می‌شود.
                </p>
              </Edit>
            </div>
            <div className="panel">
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
          {rates.map((r) => (
            <details className="panel" key={r.id}>
              <summary>
                <Link href={"/studio?tab=prices&rate=" + r.id}>
                  {r.createdAt.toLocaleString("fa-IR")} · {r.amount.toString()}{" "}
                  تومان · {r._count.history} رکورد
                </Link>
              </summary>
              برای دیدن محصولات، روی نرخ کلیک کنید.
            </details>
          ))}
          {param(q.rate) && (
            <div className="panel">
              {(
                await db.snapshot.findMany({
                  where: {
                    rateId: Number(param(q.rate)) || -1,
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
        take: tab === "home" ? 10 : 200,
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
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td>{l.actor?.name || "سیستم"}</td>
                    <td>{l.action}</td>
                    <td>{l.target}</td>
                    <td>{l.createdAt.toLocaleString("fa-IR")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      );
    }
    return <Editor op={tab} id={param(q.id)} />;
  }
  return (
    <Page title="SAVEN Studio">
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
