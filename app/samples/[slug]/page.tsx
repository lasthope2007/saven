import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/components/ui";
import { sampleProducts } from "@/lib/sample-catalog";
export const metadata = { robots: { index: false, follow: true } };
export default async function SampleDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = sampleProducts.find(p => p.slug === slug);
  if (!p) notFound();
  return <Page title={p.name}>
    <div className="split">
      <div className="panel"><Image className="art" src={p.image} alt={p.name} width={400} height={400} unoptimized /></div>
      <div className="panel">
        <small>محصول نمونه · {p.label}</small>
        <h2>{p.summary}</h2>
        <strong dir="ltr">${p.usd.toFixed(2)} USD</strong>
        <p>قیمت فرضی برای نمایش کاتالوگ</p>
        <ul>{p.specs.map(s => <li key={s}>{s}</li>)}</ul>
        <Link className="pill" href={"/samples?category=" + p.category}>محصولات این دسته</Link>
        <Link className="pill" href="/samples">همه نمونه‌ها</Link>
      </div>
    </div>
  </Page>;
}
