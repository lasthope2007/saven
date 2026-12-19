import test from "node:test";
import assert from "node:assert/strict";
import { pageWindow, productFilter } from "../lib/pages";
test("page bounds include a lookahead and text search is bounded", () => {
  assert.equal(pageWindow("-3").query.skip, 0);
  assert.deepEqual(pageWindow("2").query, { skip: 24, take: 25 });
  assert.equal(pageWindow("999999999").page, 100000);
  assert.equal(
    productFilter("x".repeat(500)).OR?.[0].name?.contains.length,
    100,
  );
});
