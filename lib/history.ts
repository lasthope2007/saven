import { Prisma } from "@prisma/client";
import { db } from "./db";
import { slug } from "./validate";
export function historySelection<T extends { slug: string }>(
  input: string | string[] | undefined,
  products: T[],
): T | undefined {
  if (input === undefined) return products[0];
  return slug.safeParse(input).success
    ? products.find((p) => p.slug === input)
    : undefined;
}
type Point = {
  id: bigint;
  usd: Prisma.Decimal;
  toman: Prisma.Decimal;
  amount: Prisma.Decimal;
  createdAt: Date;
};
export const pageSize = 40;
export async function priceHistory(
  productId: string,
  days: string,
  page: number,
) {
  const from =
    days === "all" ? undefined : new Date(Date.now() - Number(days) * 86400000);
  const where = { productId, createdAt: from ? { gte: from } : undefined };
  const dateFilter = from
    ? Prisma.sql`AND s."createdAt" >= ${from} AT TIME ZONE 'UTC'`
    : Prisma.empty;
  // Each bucket contributes actual first/last points and extrema for all three series.
  const [points, records, count] = await db.$transaction(
    [
      db.$queryRaw<Point[]>`WITH samples AS (
  SELECT s.id,s.usd,s.toman,r.amount,s."createdAt",ntile(160) OVER(ORDER BY s.id) AS bucket
  FROM "Snapshot" s JOIN "ExchangeRate" r ON r.id=s."rateId"
  WHERE s."productId"=${productId} ${dateFilter}
 ), bounds AS (
  SELECT unnest(ARRAY[min(id),max(id),
   (array_agg(id ORDER BY usd,id))[1],(array_agg(id ORDER BY usd DESC,id))[1],
   (array_agg(id ORDER BY toman,id))[1],(array_agg(id ORDER BY toman DESC,id))[1],
   (array_agg(id ORDER BY amount,id))[1],(array_agg(id ORDER BY amount DESC,id))[1]]) as id
  FROM samples GROUP BY bucket
 ) SELECT id,usd,toman,amount,"createdAt" FROM samples WHERE id IN (SELECT id FROM bounds) ORDER BY id`,
      db.snapshot.findMany({
        where,
        orderBy: { id: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          rate: { select: { amount: true } },
          event: { select: { action: true } },
        },
      }),
      db.snapshot.count({ where }),
    ],
    { isolationLevel: "RepeatableRead" },
  );
  return { points, records, count };
}
