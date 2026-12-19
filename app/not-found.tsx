import Link from "next/link";
export default function Missing() {
  return (
    <div className="panel empty">
      صفحه پیدا نشد. <Link href="/">بازگشت به خانه</Link>
    </div>
  );
}
