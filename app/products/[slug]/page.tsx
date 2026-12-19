import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db, visible, site, published } from "@/lib/db";
import { social } from "@/lib/discovery";
import { specLabels } from "@/lib/catalog";
import { Art, Cards, Save, Title, Page, context, Demo } from "@/components/ui";
import { price } from "@/lib/money";
type Props = { params: Promise<{ slug: string }> };
const get = cache(async (slug: string) =>
  db.product.findFirst({
    where: { slug, ...visible },
    include: { category: true, brand: true },
  }),
);
export async function generateMetadata({ params }: Props) {
  const p = await get((await params).slug);
  return p
    ? social(
        site,
        "/products/" + p.slug,
        p.name,
        p.seo || p.summary,
        p.images[0],
      )
    : {};
}
export default async function Detail({ params }: Props) {
  const p = await get((await params).slug);
  if (!p) notFound();
  const [data, related] = await Promise.all([
    context(),
    db.product.findMany({
      where: {
        ...published,
        categoryId: p.categoryId,
        slug: { not: p.slug },
      },
      take: 4,
    }),
  ]);
  return (
    <Page title={p.name}>
      <Demo data={data} />
      {!p.demo && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Product",
              url: site + "/products/" + p.slug,
              image: p.images.map((i) => new URL(i, site).href),
              name: p.name,
              brand: { "@type": "Brand", name: p.brand.name },
              model: p.model,
              description: p.summary,
            }).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <div className="split">
        <div className="panel">
          {(p.images.length ? p.images : [""]).map((i) => (
            <div className="mx-auto max-w-xs" key={i}>
              <Art src={i} alt={p.name} />
            </div>
          ))}
          <h2>{p.summary}</h2>
          <p>{p.body}</p>
        </div>
        <div className="panel">
          <div className="row">
            <Link className="link" href={"/products?category=" + p.categoryId}>
              {p.category.name}
            </Link>
            {p.brand.name}
            <Save p={p} data={data} />
          </div>
          <h2>
            {p.status === "UNAVAILABLE" ? "ناموجود" : price(p.usd, data.rate)}
          </h2>
          {p.usd && <bdi dir="ltr">${p.usd.toString()}</bdi>}
          <div className="actions">
            {p.status === "PUBLISHED" && (
              <Link className="primary" href={"/compare?ids=" + p.slug}>
                مقایسه محصول
              </Link>
            )}
            <Link className="pill" href={"/prices?product=" + p.slug}>
              تاریخچه قیمت
            </Link>
          </div>
          {p.status === "INCOMPLETE" && <p>اطلاعات این محصول کامل نیست.</p>}
          <table>
            <tbody>
              {Object.entries(specLabels(p.category.fields)).map(
                ([k, label]) => (
                  <tr key={k}>
                    <th>{label}</th>
                    <td dir="auto">{specLabels(p.specs)[k] || "نامشخص"}</td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      </div>
      <Title>گزینه‌های مشابه</Title>
      <Cards items={related} data={data} />
    </Page>
  );
}
