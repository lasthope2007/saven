import Image from "next/image";
import Link from "next/link";
import { sampleProducts } from "@/lib/sample-catalog";

export function SampleCards({ category = "", limit = 0 }: { category?: string; limit?: number }) {
  const products = sampleProducts.filter(p => !category || p.category === category || (category === "parts" && ["cpu","gpu","case","ram","ssd"].includes(p.category)));
  return (
    <div className="gridcards">
      {(limit ? products.slice(0, limit) : products).map(p => (
        <article className="card glass" key={p.slug}>
          <span className="badge">نمونه</span>
          <Link href={"/samples/" + p.slug}>
            <Image className="art" src={p.image} alt={p.name} width={300} height={300} unoptimized />
            <h3 dir="ltr">{p.name}</h3>
            <p>{p.summary}</p>
            <strong dir="ltr">${p.usd.toFixed(2)} USD</strong>
          </Link>
        </article>
      ))}
    </div>
  );
}

export function SampleHome() {
  return (
    <section aria-labelledby="sample-products-title">
      <div className="section-title">
        <h2 id="sample-products-title">محصولات منتخب نمونه</h2>
        <Link className="pill" href="/samples">مشاهده همه محصولات نمونه</Link>
      </div>
      <p>با نمونه‌های گوشی، لپ‌تاپ و قطعات آشنا شوید. قیمت‌ها فرضی و فقط به دلار آمریکا هستند.</p>
      <SampleCards limit={8} />
    </section>
  );
}
