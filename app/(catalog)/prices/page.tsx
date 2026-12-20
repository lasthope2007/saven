import Link from "next/link";
import { db, param, visible, type Query } from "@/lib/db";
import { context, Page, Demo, Empty } from "@/components/ui";
import { date, fa, price } from "@/lib/money";
import { pageSize, priceHistory, historySelection } from "@/lib/history";
import { current } from "@/lib/auth";
import { slug } from "@/lib/validate";
import { productFilter } from "@/lib/pages";
export const metadata = {
  title: "تحلیل قیمت",
  alternates: { canonical: "/prices" },
};
const ranges = ["7", "30", "90", "365", "all"];
export default async function Prices({
  searchParams,
}: {
  searchParams: Query;
}) {
  const s = await searchParams;
  const search = param(s.find);
  const lookup = (
    <form className="panel actions">
      <label>
        جستجوی محصول
        <input name="find" defaultValue={search} maxLength={100} />
      </label>
      <button className="pill">جستجو</button>
      <small>حداکثر ۵۰ نتیجه</small>
    </form>
  );
  const [data, products] = await Promise.all([
    context(),
    db.product.findMany({
      where: { ...visible, ...productFilter(search) },
      take: 50,
      select: { slug: true, name: true, usd: true, status: true },
      orderBy: [{ name: "asc" }, { slug: "asc" }],
    }),
  ]);
  let p = historySelection(s.product, products);
  const requested = slug.safeParse(s.product);
  if (!p && requested.success) {
    const admin = (await current())?.role === "SUPER_ADMIN";
    const archived = await db.product.findFirst({
      where: {
        slug: requested.data,
        ...visible,
        ...(admin
          ? { status: { in: [...visible.status.in, "ARCHIVED" as const] } }
          : {}),
      },
      select: { slug: true, name: true, usd: true, status: true },
    });
    if (archived) {
      products.unshift(archived);
      p = archived;
    }
  }
  if (!p)
    return (
      <Page title="تحلیل قیمت">
        {lookup}
        <Empty>محصول مورد نظر در دسترس نیست یا بایگانی شده است.</Empty>
        <Link className="pill" href="/prices">
          مشاهده فهرست قیمت‌ها
        </Link>
      </Page>
    );
  const period = ranges.includes(param(s.days)) ? param(s.days) : "30";
  const page = Math.min(100000, Math.max(1, parseInt(param(s.page)) || 1));
  const {
    points: history,
    records,
    count,
  } = await priceHistory(p.slug, period, page);
  const url = (n: number) =>
    "?product=" + p.slug + "&days=" + period + "&page=" + n;
  return (
    <Page title="تحلیل قیمت">
      <Demo data={data} />
      {lookup}
      <form className="panel actions">
        <input type="hidden" name="days" value={period} />
        <label>
          محصول
          <select name="product" defaultValue={p.slug}>
            {products.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <button className="primary">نمایش روند</button>
      </form>
      <h2>
        {p.name} ·{" "}
        {p.status === "ARCHIVED"
          ? "بایگانی‌شده · فقط سوابق"
          : p.status === "UNAVAILABLE"
            ? "ناموجود · فقط سوابق"
            : price(p.usd, data.rate)}
      </h2>
      <div className="actions">
        {ranges.map((key, i) => (
          <Link
            className={"pill " + (period === key ? "selected" : "")}
            key={key}
            href={"?product=" + p.slug + "&days=" + key}
          >
            {["۷ روز", "۳۰ روز", "۹۰ روز", "یک سال", "همه"][i]}
          </Link>
        ))}
      </div>
      {history.length < 2 ? (
        <Empty>
          برای نمایش روند، حداقل دو قیمت ثبت‌شده در این بازه لازم است.
        </Empty>
      ) : (
        ["قیمت تومان", "قیمت دلار محصول", "نرخ دلار به تومان"].map(
          (title, i) => {
            const values = history.map((h) => [h.toman, h.usd, h.amount][i]);
            const low = values.reduce((a, b) => (a.lessThan(b) ? a : b)),
              high = values.reduce((a, b) => (a.greaterThan(b) ? a : b));
            const diff = high.minus(low),
              first = values[0],
              change = first.isZero()
                ? null
                : values.at(-1)!.div(first).minus(1).mul(100).toFixed(2);
            const start = +history[0].createdAt,
              span = +history.at(-1)!.createdAt - start;
            return (
              <section className="panel" key={title}>
                <h3>{title}</h3>
                <div className="actions">
                  کمینه {low.toString()} · بیشینه {high.toString()} · تغییر{" "}
                  <bdi>{change ? change + "%" : "—"}</bdi>
                </div>
                <svg
                  role="img"
                  aria-label={title}
                  viewBox="0 0 900 135"
                  width="100%"
                  className="text-blue-500"
                >
                  <polyline
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    points={values
                      .map((v, j) =>
                        [
                          8 +
                            884 *
                              (span
                                ? (+history[j].createdAt - start) / span
                                : j / (values.length - 1)),
                          120 -
                            (diff.isZero()
                              ? 55
                              : v.minus(low).div(diff).toNumber() * 105),
                        ].join(","),
                      )
                      .join(" ")}
                  />
                </svg>
                <div className="flex justify-between" dir="ltr">
                  <small>{date(history[0].createdAt)}</small>
                  <small>{date(history.at(-1)!.createdAt)}</small>
                </div>
              </section>
            );
          },
        )
      )}
      {!!history.length && (
        <div className="panel scroll">
          <table>
            <thead>
              <tr>
                <th>زمان</th>
                <th>دلار</th>
                <th>نرخ تبدیل</th>
                <th>تومان</th>
                <th>علت</th>
              </tr>
            </thead>
            <tbody>
              {records.map((h) => (
                <tr key={String(h.id)}>
                  <td>{h.createdAt.toLocaleString("fa-IR")}</td>
                  <td>{h.usd.toString()}</td>
                  <td>{h.rate.amount.toString()}</td>
                  <td>{fa(h.toman.toString())}</td>
                  <td>
                    {h.event.action === "RATE" ? "تغییر نرخ" : "قیمت محصول"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="actions">
            <small>{fa(count)} تغییر ثبت‌شده</small>
            {page > 1 && (
              <Link className="pill" href={url(page - 1)}>
                جدیدتر
              </Link>
            )}
            {page * pageSize < count && (
              <Link className="pill" href={url(page + 1)}>
                قدیمی‌تر
              </Link>
            )}
          </div>
        </div>
      )}
    </Page>
  );
}
