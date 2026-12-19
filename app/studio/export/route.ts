import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
export async function GET() {
  await requireUser("admin");
  const rows = await db.product.findMany({
    where: { usd: { not: null } },
    select: { slug: true, usd: true },
  });
  return new Response(
    ["slug,usd", ...rows.map((r) => r.slug + "," + r.usd)].join("\r\n"),
    {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="saven-prices.csv"',
        "Cache-Control": "private, no-store",
      },
    },
  );
}
