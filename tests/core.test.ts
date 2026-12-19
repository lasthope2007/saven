import test from "node:test";
import assert from "node:assert/strict";
import {
  assess,
  evaluateBuild,
  can,
  recentAdminSession,
  recommend,
  validSelection,
  type Part,
} from "../lib/rules";
import { money, toman, totals, sumUSD } from "../lib/money";
import { parseSpecs, csv } from "../lib/validate";
import { categories } from "../lib/categories";
import { slots } from "../lib/rules";
test("fresh installation provides category-specific fields without products", () => {
  assert.equal(categories.length, new Set(categories.map((c) => c.slug)).size);
  for (const id of Object.keys(slots))
    assert.ok(categories.find((c) => c.slug === id)?.fields.usage);
  for (const cat of categories)
    assert.ok(Object.values(cat.fields).every(Boolean));
  assert.ok(categories.find((c) => c.slug === "cpu")?.fields.socket);
  assert.equal(
    categories.find((c) => c.slug === "phone")?.fields.socket,
    undefined,
  );
});
const cpu: Part = {
  name: "cpu",
  slug: "cpu",
  categoryId: "cpu",
  specs: { socket: "AM5", usage: "بازی", watts: "65" },
  usd: "120",
  images: [],
  demo: true,
};
test("exact conversion rounds ties upward and retains large values", () => {
  assert.equal(toman("10.05", "10"), 101n);
  assert.equal(toman("9999999999.99", "9999999999.99"), 99999999999800000000n);
  assert.equal(sumUSD(["0.1", "0.2"]), "0.30");
  assert.equal(totals([cpu, { usd: null }], "10"), "قیمت کامل در دسترس نیست");
  for (const v of ["0", "-1", "1.003", "1e9", ""])
    assert.equal(money.safeParse(v).success, false);
});
test("CSV rejects duplicates, invalid decimals, malformed rows", () => {
  assert.equal(csv("slug,usd\na,1.20")[0].usd, "1.20");
  for (const s of ["a,1\na,2", "a,3.456", "a", "a,-1"])
    assert.throws(() => csv("slug,usd\n" + s));
});
test("category fields constrain product specs", () => {
  assert.throws(() => parseSpecs('{"w":"2"}', { usage: "کاربری" }));
  assert.deepEqual(parseSpecs('{"cores":"2"}', { cores: "هسته" }), {
    cores: "2",
  });
});
test("missing compatibility data does not become approval", () => {
  const board = {
    ...cpu,
    categoryId: "board",
    specs: { socket: "AM4", chipset: "B650" },
  };
  const result = assess([
    cpu,
    board,
    { ...cpu, categoryId: "psu", specs: { watts: "160" } },
  ]);
  assert.deepEqual(
    result.checks.map((c) => c.state),
    ["bad", "unknown", "warn"],
  );
  assert.equal(result.recommended, 200);
  assert.equal(assess([board]).power, null);
  assert.equal(
    assess([cpu, { ...board, specs: { socket: "AM5" } }]).checks[0].state,
    "ok",
  );
});
test("comparison and build constraints", () => {
  assert.equal(
    validSelection([cpu, { ...cpu, slug: "b" }], "COMPARISON"),
    true,
  );
  assert.equal(
    validSelection([cpu, { categoryId: "board" }], "COMPARISON"),
    false,
  );
  assert.equal(validSelection([cpu, cpu], "BUILD"), false);
});
test("role boundaries", () => {
  for (const [role, expected] of Object.entries({
    VISITOR: [false, false, false],
    USER: [true, false, false],
    MODERATOR: [true, true, false],
    SUPER_ADMIN: [true, true, true],
  }))
    assert.deepEqual(
      (["user", "moderate", "admin"] as const).map((level) => can(role, level)),
      expected,
    );
  assert.ok(recentAdminSession(new Date(0), 1799999));
  assert.ok(!recentAdminSession(new Date(0), 1800000));
  assert.equal(can("USER", "moderate"), false);
  assert.equal(can("MODERATOR", "admin"), false);
  assert.equal(can("MODERATOR", "moderate"), true);
  assert.equal(can("SUPER_ADMIN", "admin"), true);
});
test("draft, publication and live Advisor gates differ", () => {
  const part = (categoryId: string, specs: Record<string, string>): Part => ({
    ...cpu,
    categoryId,
    specs,
  });
  const tower = [
    part("cpu", { ...cpu.specs, chipsets: "B650", integrated: "yes" }),
    part("board", {
      socket: "AM5",
      chipset: "B650",
      memory: "DDR5",
      maxRam: "128",
      form: "ATX",
      interfaces: "NVMe",
    }),
    part("ssd", { interface: "NVMe" }),
    part("ram", { capacity: "32", memory: "DDR5" }),
    part("case", { forms: "ATX" }),
    part("psu", { watts: "500" }),
  ];
  assert.ok(validSelection([cpu], "BUILD"));
  assert.equal(evaluateBuild([cpu]).publishable, false);
  assert.equal(evaluateBuild(tower).eligible, true);
  delete tower[1].specs.socket;
  assert.equal(evaluateBuild(tower).status, "unknown");
  assert.equal(evaluateBuild(tower).eligible, false);
  tower[1].specs.socket = "AM4";
  assert.equal(evaluateBuild(tower).publishable, false);
});
test("recommendations require budget, usage and requested spec", () => {
  assert.deepEqual(recommend([cpu], "بازی", 1200n, "10", "am5"), [cpu]);
  assert.deepEqual(recommend([cpu], "بازی", 1199n, "10", ""), []);
  assert.deepEqual(recommend([cpu], "طراحی", 1200n, "10", ""), []);
});
