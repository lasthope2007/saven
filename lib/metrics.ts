import { toman } from "./money";
import type { Part } from "./rules";
const units: Record<string, string> = {
  ram: "GB",
  storage: "GB",
  capacity: "GB",
  vram: "GB",
  maxRam: "GB",
  refresh: "Hz",
  watts: "W",
  cores: "",
  threads: "",
  weight: "g",
  length: "mm",
  clearance: "mm",
};
export function numberSpec(key: string, raw?: string) {
  if (!Object.hasOwn(units, key) || !raw) return null;
  const m = raw
    .replace(/[۰-۹]/g, (c) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c)))
    .trim()
    .match(/^(\d+(?:\.\d+)?)\s*([a-z]*)$/i);
  if (!m) return null;
  const unit = m[2].toLowerCase(),
    base = units[key].toLowerCase();
  const factor =
    (unit === "tb" && base === "gb") || (unit === "kg" && base === "g")
      ? 1000
      : !unit || unit === base
        ? 1
        : 0;
  const n = Number(m[1]) * factor;
  return n > 0 && Number.isFinite(n) ? n : null;
}
export function comparison(key: string, values: (string | undefined)[]) {
  const known = values.filter((v): v is string => !!v?.trim());
  const numbers = known.map((v) => numberSpec(key, v));
  const typed = numbers.every((n): n is number => n !== null);
  const diff =
    new Set<string | number>(
      typed ? numbers : known.map((v) => v.trim().toLowerCase()),
    ).size > 1;
  const gap =
    typed && diff
      ? (Math.max(...numbers) - Math.min(...numbers)).toLocaleString("fa-IR") +
        " " +
        units[key]
      : null;
  return { diff, gap, unknown: known.length !== values.length };
}
export const metricLabels: Record<string, string> = {
  ram: "رم",
  storage: "حافظه",
  refresh: "نرخ نوسازی",
  capacity: "ظرفیت",
  vram: "حافظه گرافیکی",
  cores: "هسته",
  threads: "رشته",
  maxRam: "حداکثر رم",
};
const fields: Record<string, string[]> = {
  phone: ["ram", "storage", "refresh"],
  laptop: ["ram", "storage"],
  tablet: ["ram", "storage"],
  cpu: ["cores", "threads"],
  gpu: ["vram"],
  monitor: ["refresh"],
  tv: ["refresh"],
  board: ["maxRam"],
  ram: ["capacity"],
  ssd: ["capacity"],
  hdd: ["capacity"],
};
// Only compare known quantities within one category. These are decision weights, not benchmark scores.
export function rank(
  parts: Part[],
  budget: bigint,
  rate: string,
  priority: string,
) {
  if (!parts.length || budget <= 0n || !rate) return [];
  const keys = Object.hasOwn(fields, parts[0].categoryId)
    ? fields[parts[0].categoryId]
    : [];
  const metrics = keys.map((k) => ({
    k,
    weight: k === priority ? 2 : 1,
    max: parts.reduce((m, p) => Math.max(m, numberSpec(k, p.specs[k]) ?? 0), 0),
  }));
  const weight = metrics.reduce((n, m) => n + m.weight, 0);
  return parts
    .map((p) => {
      let quality = 0,
        known = 0;
      const labels: string[] = [];
      for (const { k, max, weight: w } of metrics) {
        const n = numberSpec(k, p.specs[k]);
        if (n !== null && max) {
          quality += (w * n) / max;
          known++;
          labels.push(metricLabels[k] + " " + p.specs[k]);
        }
      }
      const cost = toman(p.usd!, rate);
      const headroom = Number(budget - cost) / Number(budget);
      const score = weight
        ? (0.65 * quality) / weight + 0.35 * headroom
        : headroom;
      return {
        p,
        score,
        known,
        total: keys.length,
        labels,
        remaining: budget - cost,
      };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(a.p.usd) - Number(b.p.usd) ||
        a.p.slug.localeCompare(b.p.slug),
    );
}
