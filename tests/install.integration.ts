import { randomUUID } from "node:crypto";
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { db, assertCleanCatalog } from "../lib/db";
import { categories } from "../lib/categories";

async function run() {
  const target = new URL(process.env.DATABASE_URL!);
  if (
    process.env.SAVEN_QA !== "1" ||
    !["localhost", "127.0.0.1"].includes(target.hostname) ||
    !/^saven_install_qa_[0-9]+$/.test(target.searchParams.get("schema") || "")
  )
    throw Error("Use a disposable local install test schema");
  assert.equal(await db.user.count(), 0);
  assert.equal(await db.product.count(), 0);
  const id = randomUUID(),
    email = id + "@example.com";
  const runScript = (name: string) =>
    execFileSync(
      process.execPath,
      ["--import", "tsx", "prisma/" + name + ".ts"],
      {
        env: { ...process.env, SUPER_ADMIN_EMAIL: email },
        stdio: "pipe",
        timeout: 60000,
      },
    );
  runScript("categories");
  runScript("categories");
  assert.equal(await db.category.count(), categories.length);
  assert.equal(await db.product.count(), 0);
  assert.equal(await db.exchangeRate.count(), 0);
  await assertCleanCatalog();
  await db.user.create({ data: { id, email, name: "Install QA" } });
  assert.throws(() => runScript("bootstrap"));
  assert.equal(
    (await db.user.findUniqueOrThrow({ where: { id } })).role,
    "USER",
  );
  await db.user.update({ where: { id }, data: { emailVerified: true } });
  runScript("bootstrap");
  runScript("bootstrap");
  assert.equal(
    (await db.user.findUniqueOrThrow({ where: { id } })).role,
    "SUPER_ADMIN",
  );
  assert.equal(await db.activity.count({ where: { action: "BOOTSTRAP" } }), 1);
  await db.user.update({ where: { id }, data: { role: "USER" } });
  runScript("bootstrap");
  assert.equal(
    (await db.user.findUniqueOrThrow({ where: { id } })).role,
    "USER",
  );
  console.log(
    "Clean installation, idempotent categories, verified bootstrap, replay and demotion checks passed.",
  );
}
run().finally(() => db.$disconnect());
