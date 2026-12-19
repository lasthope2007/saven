import test from "node:test";
import assert from "node:assert/strict";
import { historySelection } from "../lib/history";
test("only absent product selects a default history", () => {
  const products = [{ slug: "first" }, { slug: "unavailable" }];
  assert.equal(historySelection(undefined, products), products[0]);
  assert.equal(historySelection("unavailable", products), products[1]);
  for (const requested of [
    "",
    " first",
    "unknown",
    "archived",
    ["first", "second"],
  ])
    assert.equal(historySelection(requested, products), undefined);
  assert.equal(historySelection(undefined, []), undefined);
});
