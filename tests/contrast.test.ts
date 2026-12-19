import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
const luminance = (hex: string) =>
  hex
    .match(/../g)!
    .map((v) => parseInt(v, 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((s, v, i) => s + [0.2126, 0.7152, 0.0722][i] * v, 0.05);
test("status colors and primary gradient meet normal text contrast target", () => {
  const css = readFileSync("app/planner.css", "utf8");
  const colors = [
    ...css.matchAll(/\.(?:ok|warn|bad)\s*\{\s*color:\s*#(\w{6})/g),
  ];
  assert.equal(colors.length, 6);
  for (const [i, m] of colors.entries()) {
    const ratio = luminance(m[1]) / luminance(i < 3 ? "edf3ff" : "18294a");
    assert.ok(Math.max(ratio, 1 / ratio) >= 4.5);
  }
  const gradient = readFileSync("app/style.css", "utf8").match(
    /linear-gradient\(115deg, #(\w{6}), #(\w{6})\)/,
  )!;
  for (const color of gradient.slice(1))
    assert.ok(luminance("ffffff") / luminance(color) >= 4.5);
});
