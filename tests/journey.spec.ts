import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { db } from "../lib/db";
import { changePrices } from "../lib/pricing";
import { toman } from "../lib/money";
test.beforeAll(async () => {
  const url = new URL(process.env.DATABASE_URL || "http://invalid");
  if (
    !["127.0.0.1", "localhost"].includes(url.hostname) ||
    url.searchParams.get("schema") !== "saven_qa" ||
    process.env.SAVEN_QA !== "1" ||
    !(await db.setting.findUnique({ where: { key: "demo" } }))
  )
    throw Error("Use isolated local saven_qa with demo seed");
});
test.afterAll(() => db.$disconnect());
test("visitor searches, compares, builds and views mobile pages", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("h1")).toContainText("SAVEN");
  await page.getByPlaceholder("دنبال چه محصولی هستی؟").fill("iPhone");
  await page.getByRole("button", { name: "جستجو" }).click();
  await page.locator(".card a").first().click();
  await page.getByRole("link", { name: "مقایسه محصول", exact: true }).click();
  await page.locator("main select").nth(1).selectOption("galaxy-s24");
  await expect(page.locator(".option")).toHaveCount(2);
  await page.getByText("فقط تفاوت‌ها").click();
  await expect(page.locator(".different").first()).toBeVisible();
  await page.goto("/builder");
  await page
    .getByLabel("پردازنده", { exact: true })
    .selectOption("ryzen-5-7600");
  await page
    .getByLabel("مادربرد", { exact: true })
    .selectOption("b650-gaming-plus");
  await expect(page.locator(".ok").first()).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of [
    "/",
    "/products",
    "/compare?ids=iphone-14-pro,galaxy-s24",
    "/builder",
    "/builds",
    "/picks",
    "/advisor",
    "/articles/laptop-guide",
    "/community",
    "/prices",
  ]) {
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL("http://localhost:3117" + path);
    await expect(page.getByRole("main")).not.toContainText("صفحه پیدا نشد");
    await expect(page.locator("h1").first()).toBeVisible();
    expect(
      await page.evaluate(() => document.body.scrollWidth),
      path,
    ).toBeLessThanOrEqual(390);
  }
  await page.goto("/studio");
  await expect(page).toHaveURL(/login/);
});
test("verified account, saved sets, moderation and studio pricing", async ({
  page,
}) => {
  const email = randomUUID() + "@example.com",
    password = randomUUID();
  await page.goto("/login");
  await page.getByRole("button", { name: "ثبت‌نام", exact: true }).click();
  await page.locator("input[name=name]").fill("QA User");
  const login = async () => {
    await page.locator("[name=email]").fill(email);
    await page.locator("[name=password]").fill(password);
    await page.locator("main form button").click();
  };
  await login();
  await expect(page.locator("main [role=status]")).toContainText("تأیید حساب");
  const message = JSON.parse(await readFile(".local/last-mail.json", "utf8"));
  expect(message.to).toEqual(email);
  if (new URL(message.url).origin !== "http://localhost:3117")
    throw Error("Check QA origin");
  await page.goto(message.url);
  await page.goto("/login");
  await login();
  await expect(page).toHaveURL(/account/);
  const u = await db.user.findUniqueOrThrow({
    where: { email, emailVerified: true },
  });
  await page.goto("/studio");
  await expect(page).toHaveURL(/denied/);
  for (const path of [
    "/compare?ids=iphone-14-pro,galaxy-s24",
    "/builder?ids=ryzen-5-7600,b650-gaming-plus",
  ]) {
    await page.goto(path);
    await page.getByText("ذخیره در حساب").click();
    await expect(page).toHaveURL(/account/);
  }
  expect(await db.selection.count({ where: { ownerId: u.id } })).toBe(2);
  const form = page.locator("#listing form");
  for (const [name, value] of Object.entries({
    title: email,
    city: "تهران",
    parts: "Ryzen 5",
    description: "توضیح آزمایشی",
    contact: "https://example.com/",
  }))
    await form.locator("[name=" + name + "]").fill(value);
  await form.locator("button").click();
  await expect(page).toHaveURL(/pending/);
  const listing = await db.listing.findFirstOrThrow({
    where: { userId: u.id, status: "PENDING" },
  });
  await page.goto("/community");
  await expect(page.locator("main")).not.toContainText(email);
  await db.user.update({ where: { id: u.id }, data: { role: "MODERATOR" } });
  await page.goto("/studio?tab=prices");
  await expect(page.locator("main")).not.toContainText("نرخ فعلی");
  const review = page.locator("main .panel").filter({ hasText: email }).first();
  await review.locator("select").selectOption("APPROVED");
  await review.locator("input[type=checkbox]").check();
  await review.locator("button").click();
  await expect(page).toHaveURL(/notice=saved/);
  expect(
    (await db.listing.findUniqueOrThrow({ where: { id: listing.id } })).status,
  ).toBe("APPROVED");
  await page.goto("/community");
  await expect(page.locator("main")).toContainText(email);
  await expect(
    changePrices(u.id, randomUUID(), { rate: "1" }),
  ).rejects.toThrow();
  await db.user.update({ where: { id: u.id }, data: { role: "SUPER_ADMIN" } });
  try {
    await page.goto("/studio?tab=prices");
    const before = await db.exchangeRate.findFirstOrThrow({
      orderBy: { id: "desc" },
    });
    const rate = before.amount.plus(1).toString();
    const fx = page
      .locator("form")
      .filter({ has: page.locator("[name=rate]") });
    await fx.locator("[name=rate]").fill(rate);
    await fx.locator("[type=checkbox]").check();
    await fx.locator("button").click();
    await expect(page).toHaveURL(/notice=saved/);
    const latest = await db.exchangeRate.findFirstOrThrow({
      orderBy: { id: "desc" },
    });
    expect(latest.amount.toString()).toBe(rate);
    expect(
      await db.snapshot.count({ where: { eventId: latest.eventId } }),
    ).toBe(await db.product.count({ where: { usd: { not: null } } }));
    const productId = "galaxy-s24";
    const old = await db.snapshot.findFirstOrThrow({
      where: { eventId: latest.eventId, productId },
    });
    const usd = old.usd.plus(1).toString(),
      request = randomUUID();
    await changePrices(u.id, request, { prices: [{ slug: productId, usd }] });
    await changePrices(u.id, request, { prices: [{ slug: productId, usd }] });
    expect(await db.snapshot.count({ where: { eventId: request } })).toBe(1);
    expect(
      (
        await db.snapshot.findFirstOrThrow({ where: { eventId: request } })
      ).toman.toString(),
    ).toEqual(toman(usd, rate).toString());
    expect(
      (
        await db.snapshot.findUniqueOrThrow({ where: { id: old.id } })
      ).toman.equals(old.toman),
    ).toBe(true);
    await page.goto("/prices?product=" + productId);
    await expect(page.locator("main svg[role=img]")).toHaveCount(3);
    for (const tab of [
      "home",
      "categories",
      "brands",
      "products",
      "articles",
      "picks",
      "builds",
      "settings",
      "users",
      "activity",
      "csv",
      "reports",
    ]) {
      await page.goto("/studio?tab=" + tab);
      await expect(page.locator("h1")).toContainText("SAVEN Studio");
    }
  } finally {
    await db.user.update({
      where: { id: u.id },
      data: { role: "USER", suspended: true },
    });
  }
});
