import { z } from "zod";
import { parse } from "csv-parse/sync";
import { money } from "./money";
export const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,89}$/);
export const fieldMap = z.record(
  z
    .string()
    .regex(/^[a-z][a-zA-Z0-9_]{0,39}$/)
    .refine((k) => !Object.hasOwn(Object.prototype, k)),
  z.string().trim().min(1).max(400),
);
export function parseSpecs(value: string, fields?: unknown) {
  const result = fieldMap.parse(JSON.parse(value || "{}"));
  if (fields && Object.keys(result).some((k) => !Object.hasOwn(fields, k)))
    throw Error("fields");
  return result;
}
export function csv(text: string) {
  if (text.length > 50000) throw Error("حجم بیش از حد");
  let rows: string[][];
  try {
    rows = parse(text, { trim: true, bom: true, skip_empty_lines: true });
  } catch {
    throw Error("ساختار CSV معتبر نیست");
  }
  if (
    rows.length < 2 ||
    rows.length > 501 ||
    rows.shift()?.join(",") !== "slug,usd"
  )
    throw Error("عنوان ستون‌ها یا تعداد ردیف‌ها معتبر نیست");
  const seen = new Set<string>();
  return rows.map(([key, v], i) => {
    if (
      seen.has(key) ||
      !slug.safeParse(key).success ||
      !money.safeParse(v).success
    )
      throw Error("مقدار نامعتبر یا تکراری در ردیف " + (i + 2));
    seen.add(key);
    return { slug: key, usd: v };
  });
}
