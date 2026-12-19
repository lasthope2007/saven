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
test("RTL keyboard, menus, search, themes and responsive widths", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  const menu = page.getByRole("button", { name: "فهرست", exact: true });
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  const search = page.locator("main input[name=q]").first();
  await search.fill("iphone");
  await expect(page.locator(".search .dropdown a").first()).toBeVisible();
  await search.press("ArrowDown");
  await expect(page.locator(".search .dropdown a").first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(search).toBeFocused();
  for (const width of [390, 830, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const mode of ["dark", "light"]) {
      await page.locator("button.mode").click();
      await expect(page.locator("html")).toHaveAttribute("data-mode", mode);
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            document.documentElement.dir === "rtl" &&
            getComputedStyle(document.querySelector("button.mode")!)
              .transitionDuration === "0s",
        ),
      ).toBeTruthy();
    }
  }
  await page.goto("/prices?product=missing-qa-slug");
  await expect(page.locator("main")).toContainText("در دسترس نیست");
  await expect(page.locator("main svg[role=img]")).toHaveCount(0);
  await page.goto("/articles/laptop-guide");
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute(
    "content",
    "article",
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );
  await page.goto("/products/galaxy-s24");
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    "content",
    "http://localhost:3117/products/galaxy-s24",
  );
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(
    0,
  );
  expect(await (await page.request.get("/sitemap.xml")).text()).not.toContain(
    "<loc>",
  );
});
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
  await page.goto("/products?category=laptop&spec=ram&value=16&sort=low");
  await expect(page.locator(".card").first()).toContainText("Lenovo");
  await page.goto(
    "/products?category=laptop&spec=ram&value=16&operator=min&sort=low",
  );
  await expect(page.locator(".card").first()).toContainText("Lenovo");
  await page.goto("/products?category=laptop&spec=ram&value=9999&operator=min");
  await expect(page.locator("main h1")).toBeVisible();
  await expect(page.locator(".card")).toHaveCount(0);
  await page.goto(
    "/advisor?category=laptop&profile=" +
      encodeURIComponent("برنامه‌نویسی") +
      "&budget=60000000&need=16",
  );
  await expect(page.locator(".card").first()).toContainText("Lenovo");
  const groups = await (await page.request.get("/api/search?q=Apple")).json();
  expect(groups.some((i: { kind: string }) => i.kind === "برند")).toBeTruthy();
  expect(groups.some((i: { kind: string }) => i.kind === "محصول")).toBeTruthy();
});
test("verified account, saved sets, moderation and studio pricing", async ({
  page,
  browser,
}) => {
  const email = randomUUID() + "@example.com";
  let password = randomUUID();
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
  const message = JSON.parse(await readFile(".local/qa-mail.json", "utf8"));
  expect(message.to).toEqual(email);
  if (new URL(message.url).origin !== "http://localhost:3117")
    throw Error("Check QA origin");
  await page.goto(message.url);
  await page.goto("/login");
  await login();
  await expect(page).toHaveURL(/account/);
  await expect(page.locator("header")).toContainText("QA User");
  const u = await db.user.findUniqueOrThrow({
    where: { email, emailVerified: true },
  });
  await page.goto("/login?mode=forgot");
  await page.locator("main [name=email]").fill(email);
  await page.locator("main form button").click();
  await expect(page.locator("main [role=status]")).toContainText(
    "پیوند بازیابی",
  );
  const recovery = JSON.parse(await readFile(".local/qa-mail.json", "utf8"));
  expect(recovery.to).toEqual(email);
  if (new URL(recovery.url).origin !== "http://localhost:3117")
    throw Error("Check QA origin");
  await page.goto(recovery.url);
  password = randomUUID();
  await page.locator("main [name=password]").fill(password);
  await page.locator("main form button").click();
  await expect(page.locator("main [role=status]")).toContainText(
    "رمز تغییر کرد",
  );
  expect(await db.session.count({ where: { userId: u.id } })).toBe(0);
  await login();
  await expect(page).toHaveURL(/account/);
  await page.goto("/products/iphone-14-pro");
  await page
    .getByRole("button", { name: "ذخیره محصول", exact: true })
    .first()
    .click();
  await expect(page.locator("main .heart").first()).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(await db.saved.count({ where: { userId: u.id } })).toBe(1);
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
    description: "توضیح آزمایشی ".repeat(18),
    contact: "https://example.com/",
  }))
    await form.locator("[name=" + name + "]").fill(value);
  await form
    .locator("[name=file]")
    .setInputFiles(["public/0.webp", "public/3.webp"]);
  await form.locator("button").click();
  await expect(page).toHaveURL(/pending/);
  const listing = await db.listing.findFirstOrThrow({
    where: { userId: u.id, status: "PENDING" },
  });
  expect(listing.images).toHaveLength(2);
  const visitor = await browser.newContext();
  expect((await visitor.request.get(listing.images[0])).status()).toBe(404);
  expect((await page.request.get(listing.images[0])).ok()).toBeTruthy();
  await page.goto("/community");
  await expect(page.locator("main")).not.toContainText(email);
  await db.user.update({ where: { id: u.id }, data: { role: "MODERATOR" } });
  await page.goto("/studio?tab=prices");
  await expect(page.locator("main")).not.toContainText("نرخ فعلی");
  const review = page.locator("main .panel").filter({ hasText: email }).first();
  const decide = async (state: "REJECTED" | "CHANGES" | "ARCHIVED") => {
    await page.goto("/studio?tab=moderate&listing=" + listing.id);
    await review.locator("select").selectOption(state);
    await review.locator("[name=feedback]").fill("QA " + state);
    await review.locator("[name=confirm]").check();
    await review.locator("button").click();
    await expect(page).toHaveURL(/notice=saved/);
    expect(
      (await db.listing.findUniqueOrThrow({ where: { id: listing.id } }))
        .status,
    ).toBe(state);
  };
  for (const state of ["CHANGES", "REJECTED"] as const) {
    await decide(state);
    await page.goto("/account");
    await expect(page.getByText("QA " + state, { exact: true })).toBeVisible();
    await page.locator("main details summary").first().click();
    await page.locator("main details form button").first().click();
    await expect(page).toHaveURL(/notice=pending/);
    expect(
      (await db.listing.findUniqueOrThrow({ where: { id: listing.id } }))
        .status,
    ).toBe("PENDING");
    expect((await visitor.request.get(listing.images[0])).status()).toBe(404);
  }
  await page.goto("/studio?tab=moderate&listing=" + listing.id);
  await review.locator("select").selectOption("APPROVED");
  await review.locator("input[type=checkbox]").check();
  await review.locator("button").click();
  await expect(page).toHaveURL(/notice=saved/);
  expect(
    (await db.listing.findUniqueOrThrow({ where: { id: listing.id } })).status,
  ).toBe("APPROVED");
  await page.goto("/community");
  await expect(page.locator("main")).toContainText(email);
  const visibleImage = await visitor.request.get(listing.images[0]);
  expect(visibleImage.status()).toBe(200);
  expect(visibleImage.headers()["cache-control"]).toContain("no-store");
  await visitor.close();
  await expect(
    changePrices(u.id, randomUUID(), { rate: "1" }),
  ).rejects.toThrow();
  await db.user.update({ where: { id: u.id }, data: { role: "SUPER_ADMIN" } });
  try {
    const member = await browser.newPage();
    try {
      const address = randomUUID() + "@example.com",
        pass = randomUUID();
      await member.goto("/login");
      await member
        .getByRole("button", { name: "ثبت‌نام", exact: true })
        .click();
      await member.locator("[name=name]").fill("QA Member");
      const submit = async () => {
        await member.locator("main [name=email]").fill(address);
        await member.locator("main [name=password]").fill(pass);
        await member.locator("main form button").click();
      };
      await submit();
      await expect(member.locator("main [role=status]")).toContainText(
        "تأیید حساب",
      );
      const verify = JSON.parse(await readFile(".local/qa-mail.json", "utf8"));
      expect(verify.to).toBe(address);
      expect(new URL(verify.url).origin).toBe("http://localhost:3117");
      await member.goto(verify.url);
      await member.goto("/login");
      await submit();
      await expect(member).toHaveURL(/account/);
      const account = await db.user.findUniqueOrThrow({
        where: { email: address },
      });
      const manage = async (role: "MODERATOR" | "USER", suspended: boolean) => {
        await page.goto(
          "/studio?tab=users&search=" + encodeURIComponent(address),
        );
        const form = page
          .locator("main form")
          .filter({ has: page.locator("[name=role]") });
        await form.locator("select").selectOption(role);
        await form.locator("[name=suspend]").setChecked(suspended);
        await form.locator("[name=confirm]").check();
        await form.locator("button").click();
        await expect(page).toHaveURL(/notice=saved/);
        expect(
          await db.user.findUniqueOrThrow({ where: { id: account.id } }),
        ).toMatchObject({ role, suspended });
        expect(await db.session.count({ where: { userId: account.id } })).toBe(
          0,
        );
      };
      await manage("MODERATOR", false);
      await member.goto("/account");
      await expect(member).toHaveURL(/login/);
      await submit();
      await expect(member).toHaveURL(/account/);
      await manage("USER", true);
      await member.goto("/account");
      await expect(member).toHaveURL(/login/);
      await manage("USER", false);
      await submit();
      await expect(member).toHaveURL(/account/);
      expect(
        await db.activity.count({
          where: {
            actorId: u.id,
            action: "users",
            target: { startsWith: account.id },
          },
        }),
      ).toBe(3);
      await member.goto("/community?listing=" + listing.id);
      await member.locator("article summary").click();
      await member.locator("article [name=reason]").fill("QA listing review");
      await member.locator("article button").click();
      await expect(member).toHaveURL(/notice=sent/);
      const report = await db.report.findFirstOrThrow({
        where: { listingId: listing.id, userId: account.id, resolved: false },
      });
      await page.goto("/studio?tab=reports");
      const resolution = page.locator("main form").filter({ hasText: email });
      await resolution.locator("[name=confirm]").check();
      await resolution.locator("button").click();
      await expect(page).toHaveURL(/notice=saved/);
      expect(
        (await db.report.findUniqueOrThrow({ where: { id: report.id } }))
          .resolved,
      ).toBe(true);
      await decide("ARCHIVED");
      await member.goto("/community?listing=" + listing.id);
      await expect(member.locator("main")).not.toContainText(email);
      expect((await member.request.get(listing.images[0])).status()).toBe(404);
    } finally {
      await member.close();
    }
    await page.goto("/studio?tab=settings");
    const featured = page.locator("main input[name=featuredComparison]");
    await featured.fill("galaxy-s24,iphone-14-pro");
    await page.locator("main form button").click();
    await expect(page).toHaveURL(/notice=saved/);
    await page.goto("/");
    await expect(page.locator("main a.vs").first()).toHaveAttribute(
      "href",
      "/compare?ids=galaxy-s24,iphone-14-pro",
    );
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
    await page.goto("/studio?tab=products");
    const editor = page.locator("main form").first();
    const slug = "qa-" + randomUUID();
    await editor.locator("[name=slug]").fill(slug);
    await editor.locator("[name=name]").fill(slug);
    await editor.locator("[name=model]").fill("Staging model");
    await editor.locator("[name=brandId]").selectOption({ index: 1 });
    await editor.locator("[name=categoryId]").selectOption("phone");
    await editor.locator('[name="spec.screen"]').fill("QA");
    await editor.locator("[name=summary]").fill("مشخصات تستی ".repeat(22));
    await editor.locator("button").click();
    await expect(page).toHaveURL(/notice=saved/);
    const draft = await db.product.findUniqueOrThrow({ where: { slug } });
    expect(draft.status).toBe("DRAFT");
    expect(draft.specs).toEqual({ screen: "QA" });
    expect(
      await (await page.request.get("/api/search?q=" + slug)).json(),
    ).toEqual([]);
    await page.goto("/studio?tab=products&id=" + slug);
    await editor.locator("[name=status]").selectOption("PUBLISHED");
    await expect(editor.locator("select[name=categoryId]")).toBeEnabled();
    await expect(editor.locator("select[name=categoryId]")).toHaveValue(
      "phone",
    );
    await editor.locator('[name="confirm"]').check();
    await editor.locator("button").click();
    await expect(page).toHaveURL(/notice=saved/);
    expect(
      (await (await page.request.get("/api/search?q=" + slug)).json())[0].name,
    ).toBe(slug);
    await page.goto("/studio?tab=csv");
    await page.locator("main textarea").fill("slug,usd\n" + slug + ",9.99");
    await page.getByText("پیش‌نمایش", { exact: true }).click();
    await page.locator("main [name=confirm]").check();
    await page.getByText("ثبت گروهی", { exact: true }).click();
    await expect(page).toHaveURL(/notice=saved/);
    expect(
      (await db.product.findUniqueOrThrow({ where: { slug } })).usd?.toString(),
    ).toBe("9.99");
    await page.goto("/studio?tab=products&id=" + slug);
    await editor.locator("[name=status]").selectOption("ARCHIVED");
    await editor.locator('[name="confirm"]').check();
    await editor.locator("button").click();
    await expect(page).toHaveURL(/notice=saved/);
    expect(
      await (await page.request.get("/api/search?q=" + slug)).json(),
    ).toEqual([]);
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
