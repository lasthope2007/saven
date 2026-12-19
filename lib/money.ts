import { z } from "zod";
export const money = z
  .string()
  .regex(/^(0|[1-9]\d{0,9})(\.\d{1,2})?$/)
  .refine((v) => Number(v) > 0);
const cents = (s: string) => {
  const [w, f = ""] = s.split(".");
  return BigInt(w) * 100n + BigInt(f.padEnd(2, "0"));
};
export function toman(usd: string, rate: string) {
  return (cents(usd) * cents(rate) + 5000n) / 10000n;
}
export function sumUSD(amounts: string[]) {
  const total = amounts.reduce((x, v) => x + cents(v), 0n);
  return String(total / 100n) + "." + String(total % 100n).padStart(2, "0");
}
export const fa = (n: bigint | number | string) =>
  new Intl.NumberFormat("fa-IR").format(typeof n === "string" ? BigInt(n) : n);
export const date = (v: Date) => v.toLocaleDateString("fa-IR");
export function price(usd: unknown, rate: unknown) {
  return usd && rate
    ? fa(toman(String(usd), String(rate))) + " تومان"
    : usd
      ? "$" + String(usd)
      : "قیمت ثبت نشده";
}
export function totals(products: { usd: unknown }[], rate: unknown) {
  const vals = products.map((p) => String(p.usd));
  if (!vals.length || products.some((p) => !p.usd))
    return "قیمت کامل در دسترس نیست";
  return (
    (rate
      ? fa(vals.reduce((n, v) => n + toman(v, String(rate)), 0n)) + " تومان · "
      : "") +
    "$" +
    sumUSD(vals)
  );
}
