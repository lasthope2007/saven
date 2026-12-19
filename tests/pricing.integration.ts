import { randomUUID } from "node:crypto";
import { strict as assert } from "node:assert";
import { db, assertCleanCatalog, demoMode, preventIndexing } from "../lib/db";
import { applyPrices, changePrices } from "../lib/pricing";
import { toman } from "../lib/money";
import { priceHistory } from "../lib/history";
import { withinLimit } from "../lib/write-limit";
import { storeFiles, readMedia, discardFiles } from "../lib/media";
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
  await assert.rejects(assertCleanCatalog(), /Demo data/);
  assert.equal(await demoMode(), true);
  assert.equal(await preventIndexing(), true);
  let mediaId = "";
  await assert.rejects(
    db.$transaction(async (tx) => {
      const urls = await storeFiles(tx, [
        new Uint8Array([1]),
        new Uint8Array([2]),
      ]);
      mediaId = urls[0].slice(7);
      assert.ok(await readMedia(tx, mediaId));
      await discardFiles(tx, [urls[1]]);
      assert.equal(await readMedia(tx, urls[1].slice(7)), null);
      throw Error("media rollback");
    }),
    /media rollback/,
  );
  assert.equal(await readMedia(db, mediaId), null);
  await db.user.create({
    data: {
      id,
      email: id + "@example.com",
      name: "QA pricing",
      emailVerified: true,
      role: "SUPER_ADMIN",
    },
  });
  const other = randomUUID();
  await db.user.create({
    data: {
      id: other,
      email: other + "@example.com",
      name: "Other QA",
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
    const noop = randomUUID(),
      same = randomUUID(),
      prices = [{ slug, usd }];
    await Promise.all([
      changePrices(id, noop, { rate }),
      changePrices(id, noop, { rate }),
    ]);
    await changePrices(id, same, { prices });
    await changePrices(id, same, { prices });
    assert.equal(
      await db.activity.count({
        where: { id: { in: [noop, same] }, action: { endsWith: "_UNCHANGED" } },
      }),
      2,
    );
    const nextRate = start.amount.add(3).toString(),
      nextUsd = old.usd.add(2).toString();
    await changePrices(other, randomUUID(), { rate: nextRate });
    await changePrices(other, randomUUID(), {
      prices: [{ slug, usd: nextUsd }],
    });
    await changePrices(id, noop, { rate });
    await changePrices(id, same, { prices });
    assert.equal(
      await db.snapshot.count({ where: { eventId: { in: [noop, same] } } }),
      0,
    );
    assert.equal(
      (
        await db.exchangeRate.findFirstOrThrow({ orderBy: { id: "desc" } })
      ).amount.toString(),
      nextRate,
    );
    assert.equal(
      (await db.product.findUniqueOrThrow({ where: { slug } })).usd?.toString(),
      nextUsd,
    );
    await assert.rejects(
      changePrices(id, noop, { prices }),
      /request-conflict/,
    );
    await assert.rejects(
      changePrices(other, same, { prices }),
      /request-conflict/,
    );
    await assert.rejects(
      changePrices(id, event, { prices: [{ slug, usd: nextUsd }] }),
      /request-conflict/,
    );
    const interrupted = randomUUID(),
      slugs = [slug, "galaxy-s24"];
    const read = () =>
      db.product.findMany({
        where: { slug: { in: slugs } },
        orderBy: { slug: "asc" },
        select: { usd: true, updatedAt: true },
      });
    const before = await read();
    const batch = slugs.map((slug) => ({ slug, usd: "1.23" }));
    await assert.rejects(
      db.$transaction(async (tx) => {
        await applyPrices(tx, id, interrupted, { prices: batch });
        assert.equal(
          await tx.snapshot.count({ where: { eventId: interrupted } }),
          2,
        );
        throw Error("interrupt before commit");
      }),
      /interrupt before commit/,
    );
    assert.deepEqual(await read(), before);
    assert.equal(await db.activity.count({ where: { id: interrupted } }), 0);
    assert.equal(
      await db.snapshot.count({ where: { eventId: interrupted } }),
      0,
    );
    const allowed = await Promise.all(
      Array.from({ length: 11 }, () => withinLimit(id, "listing")),
    );
    assert.equal(allowed.filter(Boolean).length, 10);
    console.log(
      "Concurrent retry, historical price, transactional rollback and USD update passed.",
    );
  } finally {
    await db.user.delete({ where: { id: other } });
    await db.writeWindow.deleteMany({ where: { key: "listing:" + id } });
    await db.user.delete({ where: { id } });
  }
}
main().finally(() => db.$disconnect());
