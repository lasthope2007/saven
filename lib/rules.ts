export const can = (role: string, level: "user" | "moderate" | "admin") =>
  role === "SUPER_ADMIN" ||
  (role === "MODERATOR" && level !== "admin") ||
  (role === "USER" && level === "user");
export const profiles = [
  "بازی",
  "برنامه‌نویسی",
  "تدوین ویدیو",
  "طراحی گرافیک",
  "کاربری عمومی",
  "ایستگاه کاری",
];
export function recentAdminSession(createdAt: Date, now = Date.now()) {
  const elapsed = now - createdAt.getTime();
  return elapsed >= 0 && elapsed < 30 * 60 * 1000;
}
export const slots: Record<string, string> = {
  cpu: "پردازنده",
  board: "مادربرد",
  ram: "حافظه رم",
  gpu: "کارت گرافیک",
  ssd: "حافظه SSD",
  hdd: "هارد دیسک",
  psu: "منبع تغذیه",
  case: "کیس",
  cooler: "خنک‌کننده",
  monitor: "مانیتور",
  keyboard: "کیبورد",
  mouse: "ماوس",
  headphones: "هدفون",
  mic: "میکروفون",
};
export type Specs = Record<string, string>;
export type Part = {
  slug: string;
  name: string;
  categoryId: string;
  specs: Specs;
  usd: string | null;
  images: string[];
  demo: boolean;
  advantage?: string;
  limitation?: string;
};
export function validSelection(parts: { categoryId: string }[], kind: string) {
  const count = new Set(parts.map((p) => p.categoryId)).size;
  return kind === "COMPARISON"
    ? parts.length >= 2 && parts.length <= 4 && count === 1
    : parts.length > 0 &&
        count === parts.length &&
        parts.every((p) => Object.hasOwn(slots, p.categoryId));
}
export function assess(parts: Part[]) {
  const get = (k: string) => parts.find((p) => p.categoryId === k)?.specs;
  const checks: { label: string; state: "ok" | "bad" | "unknown" | "warn" }[] =
    [];
  function check(
    label: string,
    a: string,
    b: string,
    x: string,
    y = x,
    numeric = false,
  ) {
    const l = get(a),
      r = get(b);
    if (!l || !r) return;
    const v = l[x],
      w = r[y];
    const valid =
      v &&
      w &&
      (!numeric ||
        [v, w].every((x) => Number.isFinite(Number(x)) && Number(x) > 0));
    checks.push({
      label,
      state: !valid
        ? "unknown"
        : (
              numeric
                ? Number(v) <= Number(w)
                : w
                    .split(",")
                    .map((s) => s.trim().toLowerCase())
                    .includes(v.toLowerCase())
            )
          ? "ok"
          : "bad",
    });
  }
  check("سوکت پردازنده", "cpu", "board", "socket");
  check("چیپست مادربرد", "board", "cpu", "chipset", "chipsets");
  check("نسل حافظه", "ram", "board", "memory");
  check("ظرفیت رم", "ram", "board", "capacity", "maxRam", true);
  check("ابعاد مادربرد", "board", "case", "form", "forms");
  check("طول کارت گرافیک", "gpu", "case", "length", "clearance", true);
  check("اتصال SSD", "ssd", "board", "interface", "interfaces");
  check("اتصال هارد", "hdd", "board", "interface", "interfaces");
  check("سوکت خنک‌کننده", "cpu", "cooler", "socket", "sockets");
  const watts = [
    get("cpu")?.watts,
    ...(get("gpu") ? [get("gpu")?.watts] : []),
  ].map(Number);
  const power = watts.every((v) => Number.isFinite(v) && v > 0)
    ? watts.reduce((a, b) => a + b, 80)
    : null;
  const recommended = power ? Math.ceil((power * 1.3) / 50) * 50 : null;
  const supply = Number(get("psu")?.watts);
  if (get("psu"))
    checks.push({
      label: "توان منبع تغذیه",
      state:
        !power || !recommended || !Number.isFinite(supply) || !(supply > 0)
          ? "unknown"
          : supply < power
            ? "bad"
            : supply < recommended
              ? "warn"
              : "ok",
    });
  return { checks, power, recommended };
}

// A desktop tower needs a display path. An explicit integrated GPU can replace a card.
export function evaluateBuild(parts: Part[]) {
  const report = assess(parts);
  const ids = new Set(parts.map((p) => p.categoryId));
  const missing = ["cpu", "board", "ram", "psu", "case"]
    .filter((k) => !ids.has(k))
    .map((k) => slots[k]);
  if (!ids.has("ssd") && !ids.has("hdd")) missing.push("SSD یا هارد دیسک");
  const processor = parts.find((p) => p.categoryId === "cpu");
  if (
    !ids.has("gpu") &&
    !["yes", "بله"].includes(
      processor?.specs.integrated?.trim().toLowerCase() || "",
    )
  )
    missing.push("گرافیک مجزا یا مجتمع تأییدشده");
  const has = (state: string) => report.checks.some((c) => c.state === state);
  const status =
    (!validSelection(parts, "BUILD") && parts.length) || has("bad")
      ? "bad"
      : missing.length
        ? "incomplete"
        : has("unknown")
          ? "unknown"
          : has("warn")
            ? "warn"
            : "ok";
  return {
    ...report,
    status,
    missing,
    publishable: status !== "bad" && status !== "incomplete",
    eligible: status === "ok" && parts.every((p) => p.usd),
  };
}
export function buildLabel(result: ReturnType<typeof evaluateBuild>) {
  if (result.status === "incomplete")
    return "سیستم ناقص · نیاز به " + result.missing.join("، ");
  return result.status === "bad"
    ? "ناسازگار"
    : result.status === "unknown"
      ? "اطلاعات سازگاری ناکافی است"
      : result.status === "warn"
        ? "نیاز به بررسی"
        : "سازگار در بررسی‌های انجام‌شده";
}
export const match = (s: string, q: string) =>
  normalize(s).includes(normalize(q));
export function normalize(s: string) {
  return s
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\s\u200c-]/g, "");
}
export function recommend(
  parts: Part[],
  profile: string,
  budget: bigint,
  rate: string,
  requirement: string,
) {
  return parts
    .filter(
      (p) =>
        p.usd &&
        rate &&
        p.specs.usage
          ?.split(",")
          .map((v) => v.trim())
          .includes(profile) &&
        match(Object.values(p.specs).join(" "), requirement) &&
        toman(p.usd, rate) <= budget,
    )
    .sort((a, b) => Number(a.usd) - Number(b.usd));
}
import { toman } from "./money";
