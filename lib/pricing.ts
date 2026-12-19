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
      if (!fx)
        for (const { slug, usd } of items) {
          const p = await tx.product.findUniqueOrThrow({ where: { slug } });
          if (!p.usd?.equals(usd)) {
            await tx.product.update({ where: { slug }, data: { usd } });
            updated.push(slug);
          }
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
 SELECT slug,usd,${rate.id},round(usd * ${rate.amount}::numeric),${id},clock_timestamp() FROM "Product" WHERE usd IS NOT NULL ${predicate}`;
    },
    { timeout: 30000 },
  );
}
