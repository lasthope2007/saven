import test from "node:test";
import assert from "node:assert/strict";
import { rank, comparison, numberSpec } from "../lib/metrics";
import { recommend } from "../lib/rules";
test("numeric differences distinguish unknown from unequal and normalize units", () => {
  assert.equal(numberSpec("ram", "۱۶ GB"), 16);
  assert.equal(numberSpec("ram", "12 Hz"), null);
  assert.equal(comparison("weight", ["1.5 kg", "1500 g"]).diff, false);
  assert.equal(comparison("storage", ["1 TB", "500 GB"]).diff, true);
  assert.equal(comparison("refresh", [undefined, "60Hz"]).diff, false);
  assert.ok(comparison("cores", ["6", "8", undefined]).unknown);
});
test("priorities change ordering while budget and missing data remain explicit", () => {
  const laptop = (slug: string, usd: string, ram: string, storage: string) => ({
    slug,
    name: slug,
    categoryId: "laptop",
    usd,
    images: [],
    demo: false,
    specs: { usage: "کاربری عمومی", ram, storage },
  });
  const items = [
    laptop("a", "100", "8 GB", "1 TB"),
    laptop("b", "101", "16 GB", "500 GB"),
    laptop("c", "99", "", ""),
    laptop("d", "120", "32 GB", "2 TB"),
  ];
  const options = recommend(items, "کاربری عمومی", 110n, "1", "");
  assert.equal(options.length, 3);
  assert.equal(rank(options, 110n, "1", "ram")[0].p.slug, "b");
  assert.equal(rank(options, 110n, "1", "storage")[0].p.slug, "a");
  assert.equal(rank(options, 110n, "1", "ram").at(-1)?.known, 0);
});
