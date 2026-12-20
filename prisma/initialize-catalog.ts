// Explicit first-install command only. Never run from postinstall, build or startup.
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { categories } from "../lib/categories";
import { environment } from "../lib/environment";

const expected = [
  "202612190001_init",
  "202612190002_editorial_and_write_limits",
];
const env = process.env;
let stage = "target verification";
async function initialize() {
  const { catalogOnly } = environment(env);
  const direct = new URL(env.DATABASE_URL_UNPOOLED!);
  if (
    !catalogOnly ||
    env.VERCEL_ENV !== "production" ||
    env.VERCEL_GIT_REPO_OWNER !== "lasthope2007" ||
    env.VERCEL_GIT_REPO_SLUG !== "saven" ||
    env.VERCEL_GIT_COMMIT_REF !== "main" ||
    (env.VERCEL_PROJECT_ID &&
      env.VERCEL_PROJECT_ID !== "prj_c2Kcjz80ksvxqkX4e3RFYiTIxPEF") ||
    !env.NEON_PROJECT_ID ||
    !direct.hostname.endsWith(".neon.tech") ||
    (direct.searchParams.get("schema") || "public") !== "public"
  )
    throw Error();
  const dirs = readdirSync("prisma/migrations")
    .filter((d) => d !== "migration_lock.toml")
    .sort();
  if (dirs.join() !== expected.join()) throw Error();
  const db = new PrismaClient({ datasourceUrl: direct.href });
  try {
    stage = "empty database check";
    const tables = (await db.$queryRaw`SELECT 1 FROM information_schema.tables
      WHERE table_schema NOT IN ('pg_catalog','information_schema') AND table_schema NOT LIKE 'pg_%'
      AND table_schema NOT IN ('neon','neon_utils') LIMIT 1`) as unknown[];
    if (tables.length) throw Error();
    console.log("SAVEN verified empty database");
    const options = {
      env: { ...env, DIRECT_URL: direct.href },
      stdio: "pipe" as const,
    };
    stage = "migrations";
    execFileSync("node_modules/.bin/prisma", ["migrate", "deploy"], options);
    execFileSync("node_modules/.bin/prisma", ["migrate", "status"], options);
    console.log("SAVEN verified both migrations", expected.join(", "));
    stage = "category initialization";
    execFileSync("node_modules/.bin/tsx", ["prisma/categories.ts"], options);
    stage = "catalog verification";
    const [count, products, users, listings, rates] = await Promise.all([
      db.category.count(),
      db.product.count(),
      db.user.count(),
      db.listing.count(),
      db.exchangeRate.count(),
    ]);
    if (count !== categories.length || products || users || listings || rates)
      throw Error();
    console.log(
      "SAVEN verified categories",
      count,
      "products",
      products,
      "users",
      users,
      "listings",
      listings,
      "rates",
      rates,
    );
  } finally {
    await db.$disconnect();
  }
}
initialize().catch((error) => {
  const code = /^P\d{4}$/.test(error?.code) ? error.code : "";
  console.error("SAVEN initialization stopped at", stage, code);
  process.exitCode = 1;
});
