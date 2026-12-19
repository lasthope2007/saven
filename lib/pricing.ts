import { Prisma } from "@prisma/client";
import { db } from "./db";
import { money } from "./money";
type Change = { rate: string } | { prices: { slug: string; usd: string }[] };
export async function changePrices(
  actorId: string,
  id: string,
  change: Change,
) {
  const items = "prices" in change ? change.prices : [];
  if ("rate" in change) money.parse(change.rate);
  else if (
    !items.length ||
    items.some((i) => !money.safeParse(i.usd).success) ||
    new Set(items.map((i) => i.slug)).size !== items.length
  )
    throw Error("prices");
  return db.$transaction(
    async (tx) => {
      // Serialize product and FX events even when the previous rate does not exist.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(170172)`;
      await tx.user.findFirstOrThrow({
        where: {
          id: actorId,
          role: "SUPER_ADMIN",
          suspended: false,
          emailVerified: true,
        },
      });
      if (await tx.activity.findUnique({ where: { id } })) return;
      const previous = await tx.exchangeRate.findFirst({
        orderBy: { id: "desc" },
      });
      const fx = "rate" in change;
      if (fx && previous?.amount.equals(change.rate)) return;
      if (!fx && !previous) throw Error("rate");
      const updated: string[] = [];
      if (!fx) {
        const rows = items.map(
          ({ slug, usd }) => Prisma.sql`(${slug}::text,${usd}::numeric)`,
        );
        const count = await tx.product.count({
          where: { slug: { in: items.map((i) => i.slug) } },
        });
        if (count !== items.length) throw Error("unknown");
        const changed = await tx.$queryRaw<{ slug: string }[]>`
          UPDATE "Product" p SET usd=v.usd,"updatedAt"=statement_timestamp() AT TIME ZONE 'UTC'
          FROM (VALUES ${Prisma.join(rows)}) AS v(slug,usd)
          WHERE p.slug=v.slug AND p.usd IS DISTINCT FROM v.usd RETURNING p.slug`;
        updated.push(...changed.map((p) => p.slug));
      }
      if (!fx && !updated.length) return;
      await tx.activity.create({
        data: {
          actorId,
          id,
          action: fx ? "RATE" : "USD",
          target: fx ? change.rate : updated.join(","),
        },
      });
      const rate = fx
        ? await tx.exchangeRate.create({
            data: { amount: change.rate, eventId: id },
          })
        : previous!;
      const predicate = fx
        ? Prisma.empty
        : Prisma.sql`AND slug IN (${Prisma.join(updated)})`;
      await tx.$executeRaw`INSERT INTO "Snapshot" ("productId",usd,"rateId",toman,"eventId","createdAt")
 SELECT slug,usd,${rate.id},round(usd * ${rate.amount}::numeric),${id},statement_timestamp() AT TIME ZONE 'UTC' FROM "Product" WHERE usd IS NOT NULL ${predicate}`;
    },
    { timeout: 30000 },
  );
}
