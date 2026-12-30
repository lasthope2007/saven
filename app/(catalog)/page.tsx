import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  LayoutGrid,
  Star,
  Scale,
  ChartNoAxesCombined,
  Rocket,
  Monitor,
} from "lucide-react";
import { Title, Editorial, context, Card, Demo, Empty } from "@/components/ui";
import { SampleHome } from "@/components/sample-catalog";
import { Slider } from "@/components/slider";
import { SearchBox } from "@/components/search";
import { db, publicPick } from "@/lib/db";
export const metadata = { alternates: { canonical: "/" } };
const cats = [
  ["", "همه دسته‌بندی‌ها", "مشاهده بیشتر", ""],
  ["phone", "گوشی موبایل", "بهترین پیشنهادها", "8"],
  ["laptop", "لپ‌تاپ", "مقایسه حرفه‌ای", "0"],
  ["headphones", "هدفون و هندزفری", "کیفیت و ارزش خرید", "4"],
  ["monitor", "مانیتور", "انتخاب هوشمند", "3"],
  ["parts", "قطعات کامپیوتر", "بررسی و مقایسه", "5"],
];
const tools = [
  ["picks", "پیشنهادهای روز", "برترین انتخاب‌های امروز", Star],
  ["builder", "اسمبل سیستم", "سیستم دلخواهت رو بساز", Monitor],
  ["compare", "مقایسه محصولات", "تفاوت‌ها رو ببین", Scale],
  ["prices", "تحلیل قیمت", "نمودار و تاریخچه قیمت‌ها", ChartNoAxesCombined],
  ["advisor", "دستیار انتخاب", "با بودجه‌ات انتخاب کن", Rocket],
] as const;
export default async function Home() {
  const [data, picks, headline] = await Promise.all([
    context(),
    db.pick.findMany({
      where: { ...publicPick, productId: { not: null } },
      include: { product: true },
      orderBy: { updatedAt: "desc" },
      take: 12,
    }),
    db.setting.findUnique({ where: { key: "headline" } }),
  ]);
  return (
    <>
      <section className="hero">
        <div className="scene">
          <Image
            src="/hero.webp"
            alt="لپ‌تاپ، گوشی و تجهیزات کامپیوتر"
            fill
            unoptimized
            priority
          />
        </div>
        <div className="copy">
          <h1>
            {headline?.value || "هوشمندانه‌تر انتخاب کن،"}
            <br />
            <span>
              با <b dir="ltr">SAVEN</b>
            </span>
          </h1>
          <p>مقایسه، تحلیل و انتخاب بهترین محصولات دیجیتال</p>
          <SearchBox />
        </div>
      </section>
      <SampleHome />
      <div className="categories shortcuts">
        {cats.map(([id, label, caption, img]) => (
          <Link
            className="glass"
            key={id}
            href={"/samples" + (id ? "?category=" + id : "")}
          >
            {img ? (
              <Image
                alt=""
                width={50}
                height={50}
                src={"/" + img + ".webp"}
                unoptimized
              />
            ) : (
              <LayoutGrid />
            )}
            <div>
              <h3>{label}</h3>
              <p>{caption}</p>
            </div>
            <i>
              <ArrowLeft />
            </i>
          </Link>
        ))}
      </div>
      <section className="features">
        <Title>ابزارهای قدرتمند SAVEN</Title>
        <div className="tools shortcuts">
          {tools.map(([id, label, caption, Icon]) => (
            <Link className="glass" key={id} href={"/" + id}>
              <Icon />
              <div>
                <h3>{label}</h3>
                <p>{caption}</p>
              </div>
              <i>
                <ArrowLeft />
              </i>
            </Link>
          ))}
        </div>
      </section>
      {picks.length > 0 && <section className="featured">
        <div className="whale">
          <Title>منتخب‌های SAVEN</Title>
          <p>بهترین انتخاب‌ها در بازه‌های قیمتی مختلف</p>
          <Demo data={data} />
          <Image alt="" width={310} height={310} unoptimized src="/15.webp" />
          <Link className="primary" href="/picks">
            همه پیشنهادها <ArrowLeft size={17} />
          </Link>
        </div>
        {picks.length ? (
          <Slider>
            {picks.map(
              ({ id, product: p, title }, i) =>
                p && (
                  <Card key={id} p={p} index={i} badge={title} data={data} />
                ),
            )}
          </Slider>
        ) : (
          <Empty>
            پس از انتشار پیشنهادها در استودیو، اینجا نمایش داده می‌شوند.
          </Empty>
        )}
      </section>}
      {picks.length > 0 ? <Editorial data={data} /> : (
        <section className="features">
          <Title>راهنمای انتخاب</Title>
          <div className="split">
            <Link className="panel" href="/samples?category=laptop">
              <h3>برای لپ‌تاپ از کجا شروع کنیم؟</h3>
              <p>نوع کاربری، مقدار رم و وزن را در کنار بودجه دلاری مقایسه کنید.</p>
            </Link>
            <Link className="panel" href="/samples?category=parts">
              <h3>انتخاب قطعات کامپیوتر</h3>
              <p>پیش از انتخاب پردازنده و مادربرد، سوکت و نسل حافظه را بررسی کنید.</p>
            </Link>
          </div>
        </section>
      )}
    </>
  );
}
