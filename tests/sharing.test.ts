import test from "node:test";
import assert from "node:assert/strict";
import { slots } from "../lib/rules";
import { restore } from "../lib/sharing";
test("full 14-slot shared tower and unresolved products", () => {
  const items = Object.keys(slots).map((categoryId) => ({
    categoryId,
    slug: categoryId.padEnd(90, "x"),
  }));
  const ids = items.map((i) => i.slug),
    raw = ids.join(",");
  assert.equal(ids.length, 14);
  assert.deepEqual(restore(raw, true, items), {
    initial: ids,
    missing: [],
    invalid: false,
  });
  assert.deepEqual(restore(raw, true, items.slice(1)).missing, [ids[0]]);
  for (const x of [raw + "a", ["a", "b"], "bad!", "a,a", ",a"])
    assert.ok(restore(x, true, items).invalid);
  assert.deepEqual(restore(ids.slice(0, 2).join(","), false, items).missing, [
    ids[1],
  ]);
});
