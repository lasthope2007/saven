import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { personal } from "@/lib/actions";
import {
  Page,
  Title,
  Notice,
  context,
  Cards,
  Empty,
  setLink,
  Demo,
} from "@/components/ui";
import { param, db, visible, type Query } from "@/lib/db";
import { ListingForm } from "@/components/listing";
import { SignOut } from "@/components/login";
export const metadata = { title: "حساب من", robots: { index: false } };
const states = {
  PENDING: "در انتظار بررسی",
  APPROVED: "تأیید شده",
  REJECTED: "رد شده",
  CHANGES: "نیاز به اصلاح",
  ARCHIVED: "بایگانی شده",
};
export default async function Account({
  searchParams,
}: {
  searchParams: Query;
}) {
  const u = await requireUser();
  const [data, stored, sets, listings] = await Promise.all([
    context(),
    db.product.findMany({
      where: { ...visible, saved: { some: { userId: u.id } } },
    }),
    db.selection.findMany({
      where: { ownerId: u.id },
      include: { items: { orderBy: { position: "asc" } } },
    }),
    db.listing.findMany({ where: { userId: u.id } }),
  ]);
  return (
    <Page title="حساب من">
      <Notice id={param((await searchParams).notice)} />
      <Demo data={data} />
      <form className="actions panel" action={personal}>
        <label>
          نام نمایشی
          <input
            name="name"
            defaultValue={u.name}
            minLength={2}
            maxLength={120}
            required
          />
        </label>
        <bdi>{u.email}</bdi>
        <button className="primary" name="action" value="profile">
          ویرایش نام
        </button>
        <Link className="pill" href="/login?mode=forgot">
          بازیابی رمز
        </Link>
      </form>
      <div className="actions">
        <SignOut />
        <form action={personal}>
          <button className="pill" name="action" value="revokeOthers">
            خروج از سایر دستگاه‌ها
          </button>
        </form>
        {u.role !== "USER" && (
          <Link className="primary" href="/studio">
            SAVEN Studio
          </Link>
        )}
      </div>
      <section id="saved">
        <Title>محصولات ذخیره‌شده</Title>
        <Cards items={stored} data={data} />
      </section>
      <Title>مقایسه‌ها و سیستم‌های من</Title>
      {sets.length ? (
        sets.map((s) => (
          <form key={s.id} action={personal} className="panel row">
            <Link href={setLink(s)}>
              {s.kind === "BUILD" ? "سیستم" : "مقایسه"} · {s.title}
            </Link>
            <input type="hidden" name="id" value={s.id} />
            <button className="pill" name="action" value="removeSet">
              حذف
            </button>
          </form>
        ))
      ) : (
        <Empty />
      )}
      <Title>سیستم‌های ارسالی</Title>
      {listings.map((l) => (
        <div className="panel" key={l.id}>
          <h3>
            {l.title} · {states[l.status]}
          </h3>
          <p>{l.feedback}</p>
          <details>
            <summary>ویرایش و ارسال دوباره</summary>
            <ListingForm item={l} />
          </details>
          <form action={personal}>
            <input type="hidden" name="id" value={l.id} />
            <button className="pill" name="action" value="removeListing">
              حذف آگهی
            </button>
          </form>
        </div>
      ))}
      <section id="listing" className="panel">
        <h2>معرفی سیستم من</h2>
        <ListingForm />
      </section>
    </Page>
  );
}
