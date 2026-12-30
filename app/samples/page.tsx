import Link from "next/link";
import { Page } from "@/components/ui";
import { SampleCards } from "@/components/sample-catalog";
export const metadata = { title: "کاتالوگ نمونه", robots: { index: false, follow: true } };
export default async function Samples({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const value = (await searchParams).category;
  const category = typeof value === "string" ? value : "";
  const cats = [["","همه"],["phone","گوشی"],["laptop","لپ‌تاپ"],["earbuds","هندزفری"],["headphones","هدفون"],["monitor","مانیتور"],["parts","قطعات"]];
  return <Page title="کاتالوگ نمونه">
    <p>قیمت‌ها برای نمایش نمونه هستند و موجودی یا پیشنهاد فروش واقعی را نشان نمی‌دهند. همه قیمت‌ها به دلار آمریکا هستند.</p>
    <div className="actions">{cats.map(([id,label]) => <Link key={id} className={"pill " + (category === id ? "selected" : "")} href={"/samples" + (id ? "?category=" + id : "")}>{label}</Link>)}</div>
    <SampleCards category={category} />
  </Page>;
}
