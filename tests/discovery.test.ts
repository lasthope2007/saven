import test from "node:test";
import assert from "node:assert/strict";
import { canonical, featuredPair, social } from "../lib/discovery";
test("editorial comparisons require two distinct current same-category products", () => {
  const products = [
    { slug: "a", categoryId: "cpu" },
    { slug: "b", categoryId: "cpu" },
    { slug: "c", categoryId: "gpu" },
  ];
  assert.deepEqual(featuredPair("b,a", products), ["b", "a"]);
  for (const invalid of ["a,a", "a,c", "missing,b", "c", "a,b,c"])
    assert.deepEqual(featuredPair(invalid, products), []);
});
test("pagination and social cards preserve the canonical origin", () => {
  assert.equal(
    canonical("/products?category=cpu", "2"),
    "/products?category=cpu&page=2",
  );
  assert.equal(canonical("/articles", "-1"), "/articles");
  const m = social(
    "https://shop.example.org",
    "/articles/guide",
    "guide",
    "description",
    "/media/image",
    true,
  );
  assert.equal(m.openGraph?.url, "https://shop.example.org/articles/guide");
  assert.deepEqual(m.openGraph?.images, [
    "https://shop.example.org/media/image",
  ]);
});
