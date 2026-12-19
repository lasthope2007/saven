import { randomUUID } from "node:crypto";
import { strict as assert } from "node:assert";
import { db } from "../lib/db";
import { changePrices } from "../lib/pricing";
import { toman } from "../lib/money";
import { priceHistory } from "../lib/history";
import { withinLimit } from "../lib/write-limit";
async function main() {
  const url = new URL(process.env.DATABASE_URL!);
  if (
    process.env.SAVEN_QA !== "1" ||
    !["localhost", "127.0.0.1"].includes(url.hostname) ||
    url.searchParams.get("schema") !== "saven_qa" ||
    !(await db.setting.findUnique({ where: { key: "demo" } }))
  )
    throw Error("Requires seeded QA database");
  const id = randomUUID();
  await db.user.create({
    data: {
      id,
      email: id + "@example.com",
      name: "QA pricing",
      emailVerified: true,
      role: "SUPER_ADMIN",
    },
  });
  try {
    const start = await db.exchangeRate.findFirstOrThrow({
      orderBy: { id: "desc" },
    });
    const slug = "iphone-14-pro",
      op = randomUUID(),
      rate = start.amount.add("1.5").toString();
    await Promise.all([
      changePrices(id, op, { rate }),
      changePrices(id, op, { rate }),
    ]);
    const count = await db.product.count({ where: { usd: { not: null } } });
    assert.equal(await db.snapshot.count({ where: { eventId: op } }), count);
    const old = await db.snapshot.findFirstOrThrow({
      where: { productId: slug, eventId: op },
    });
    assert.equal(
      old.toman.toString(),
      toman(old.usd.toString(), rate).toString(),
    );
    const usd = old.usd.add("0.01").toString();
    await assert.rejects(
      changePrices(id, randomUUID(), {
        prices: [
          { slug, usd },
          { slug: "missing-qa-product", usd },
        ],
      }),
    );
    assert.equal(
      (await db.product.findUniqueOrThrow({ where: { slug } })).usd?.toString(),
      old.usd.toString(),
    );
    const event = randomUUID();
    await changePrices(id, event, { prices: [{ slug, usd }] });
    assert.equal(
      (
        await db.snapshot.findFirstOrThrow({ where: { eventId: event } })
      ).toman.toString(),
      toman(usd, rate).toString(),
    );
    assert.equal(
      (
        await db.snapshot.findUniqueOrThrow({ where: { id: old.id } })
      ).toman.toString(),
      old.toman.toString(),
    );
    const history = await priceHistory(slug, "7", 1);
    assert.ok(history.count >= 2);
    assert.equal(history.points.at(-1)?.usd.toString(), usd);
    assert.equal(history.points.at(-1)?.amount.toString(), rate);
    assert.equal(history.records[0].eventId, event);
    const allowed = await Promise.all(
      Array.from({ length: 11 }, () => withinLimit(id, "listing")),
    );
    assert.equal(allowed.filter(Boolean).length, 10);
    console.log(
      "Concurrent retry, historical price, transactional rollback and USD update passed.",
    );
  } finally {
    await db.writeWindow.deleteMany({ where: { key: "listing:" + id } });
    await db.user.delete({ where: { id } });
  }
}
main().finally(() => db.$disconnect());
