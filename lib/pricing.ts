import { Prisma } from "@prisma/client";
import { db } from "./db";
import { money } from "./money";
import { slug } from "./validate";
type Change = { rate: string } | { prices: { slug: string; usd: string }[] };
export async function changePrices(
  actorId: string,
  id: string,
  change: Change,
) {
  return db.$transaction((tx) => applyPrices(tx, actorId, id, change), {
    timeout: 30000,
  });
}

export async function applyPrices(
  tx: Prisma.TransactionClient,
  actorId: string,
  id: string,
  change: Change,
) {
  const items = "prices" in change ? change.prices : [];
  if ("rate" in change) money.parse(change.rate);
  else if (
    !items.length ||
    items.some(
      (i) => !slug.safeParse(i.slug).success || !money.safeParse(i.usd).success,
    ) ||
    new Set(items.map((i) => i.slug)).size !== items.length
  )
    throw Error("prices");
  // The audit target includes all requested values, even unchanged batch rows.
  // Slugs cannot contain either separator. Old slug-only events fail closed.
  const decimal = (v: string) => new Prisma.Decimal(v).toFixed(2);
  const action = "rate" in change ? "RATE" : "USD";
  const target =
    "rate" in change
      ? decimal(change.rate)
      : items
          .map((i) => i.slug + "=" + decimal(i.usd))
          .sort()
          .join(", ");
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
  const receipt = await tx.activity.findUnique({ where: { id } });
  if (receipt) {
    if (
      receipt.actorId !== actorId ||
      receipt.target !== target ||
      ![action, action + "_UNCHANGED"].includes(receipt.action)
    )
      throw Error("request-conflict");
    return;
  }
  const previous = await tx.exchangeRate.findFirst({
    orderBy: { id: "desc" },
  });
  const fx = "rate" in change;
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
  const unchanged = fx ? previous?.amount.equals(change.rate) : !updated.length;
  await tx.activity.create({
    data: {
      actorId,
      id,
      action: unchanged ? action + "_UNCHANGED" : action,
      target,
    },
  });
  if (unchanged) return;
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
}
