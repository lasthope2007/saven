import Markdown from "react-markdown";
import { db, visible, site } from "@/lib/db";
import { social } from "@/lib/discovery";
import { Page, Title, context, Demo, Cards, Art, Story } from "@/components/ui";
import { notFound } from "next/navigation";
import { date } from "@/lib/money";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const a = await db.article.findFirst({
    where: { slug, status: "PUBLISHED" },
  });
  return a
    ? social(
        site,
        "/articles/" + slug,
        a.title,
        a.seo || a.body.slice(0, 145),
        a.image,
        true,
      )
    : {};
}
export default async function Article({ params }: Props) {
  const { slug } = await params;
  const a = await db.article.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: {
      author: { select: { name: true } },
      products: { where: visible },
    },
  });
  if (!a) notFound();
  const data = await context(),
    related = await db.article.findMany({
      where: {
        status: "PUBLISHED",
        slug: { not: slug },
        OR: [{ category: a.category }, { tags: { hasSome: a.tags } }],
      },
      take: 3,
    });
  return (
    <Page title={a.title}>
      <Demo data={data} />
      {!data.demo && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Article",
              headline: a.title,
              url: site + "/articles/" + a.slug,
              dateModified: a.updatedAt.toISOString(),
              inLanguage: "fa",
              image: a.image ? new URL(a.image, site).href : undefined,
              author: a.author
                ? { "@type": "Person", name: a.author.name }
                : { "@type": "Organization", name: "ساون" },
            }).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <article className="panel prose">
        <small>
          {a.author?.name || "تحریریه ساون"} · {date(a.updatedAt)} ·{" "}
          {a.category}
        </small>
        {a.image && <Art src={a.image} />}
        <Markdown skipHtml>{a.body}</Markdown>
        <p>{a.tags.join(" · ")}</p>
      </article>
      {!!a.products.length && (
        <>
          <Title>محصولات مرتبط</Title>
          <Cards items={a.products} data={data} />
        </>
      )}
      {related.map((b) => (
        <Story key={b.slug} a={b} />
      ))}
    </Page>
  );
}
