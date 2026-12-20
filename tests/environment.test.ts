import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { environment } from "../lib/environment";
test("Vercel stays read-only and requires matching TLS Neon connections", () => {
  const e = {
    VERCEL: "1",
    VERCEL_PROJECT_PRODUCTION_URL: "catalog.example.org",
    DATABASE_URL: "postgresql://db-pooler.example.org/catalog?sslmode=require",
    DATABASE_URL_UNPOOLED:
      "postgresql://db.example.org/catalog?sslmode=require",
  };
  assert.deepEqual(environment(e), {
    hosted: true,
    catalogOnly: true,
    site: "https://catalog.example.org",
  });
  assert.equal(
    environment({ ...e, BETTER_AUTH_SECRET: randomUUID() }).catalogOnly,
    true,
  );
  assert.throws(
    () => environment({ ...e, DATABASE_URL_UNPOOLED: undefined }),
    /TLS/,
  );
  assert.throws(
    () => environment({ ...e, DATABASE_URL_UNPOOLED: e.DATABASE_URL }),
    /branch/,
  );
  assert.throws(() => environment({ ...e, ALLOW_LOCAL_SEED: "yes" }), /Unset/);
});
test("development defaults and fail-closed hosting", () => {
  assert.equal(environment({}).site, "http://localhost:3000");
  assert.throws(
    () => environment({ NODE_ENV: "production" }),
    /BETTER_AUTH_URL/,
  );
  const e = {
    NODE_ENV: "production",
    BETTER_AUTH_URL: "https://shop.example.org",
    DATABASE_URL: "postgresql://db-pooler.example.org/catalog?sslmode=require",
    DIRECT_URL: "postgresql://db.example.org/catalog?sslmode=require",
    BETTER_AUTH_SECRET: randomUUID(),
    GOOGLE_CLIENT_ID: randomUUID(),
    GOOGLE_CLIENT_SECRET: randomUUID(),
    RESEND_API_KEY: randomUUID(),
    EMAIL_FROM: "test@example.org",
  };
  assert.equal(environment(e).site, e.BETTER_AUTH_URL);
  for (const key of Object.keys(e).slice(1))
    assert.throws(() => environment({ ...e, [key]: "" }));
  for (const value of [
    "https://localhost",
    "https://127.0.0.1",
    "http://shop.example.org",
    "https://shop.example.org/path",
  ])
    assert.throws(() => environment({ ...e, BETTER_AUTH_URL: value }));
  assert.throws(
    () =>
      environment({ ...e, VERCEL: "1", SAVEN_ENV: "local", LOCAL_MAIL: "yes" }),
    /Unset/,
  );
  assert.throws(
    () =>
      environment({
        ...e,
        DIRECT_URL: e.DIRECT_URL.replace("catalog", "wrong"),
      }),
    /branch/,
  );
  assert.throws(() => environment({ ...e, SAVEN_ENV: "local" }), /loopback/);
});
