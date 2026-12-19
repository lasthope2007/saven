import { slug } from "./validate";
import { slots } from "./rules";
export type Shared = string | string[] | undefined;
export function sharedIds(raw: Shared, build: boolean) {
  const max = build ? 14 : 4;
  if (raw === undefined) return { ids: [] as string[], invalid: false };
  if (typeof raw !== "string" || raw.length > max * 91 - 1)
    return { ids: [] as string[], invalid: true };
  const pieces = raw.split(",");
  if (pieces.length > max) return { ids: [] as string[], invalid: true };
  const ids = [...new Set(pieces.filter((x) => slug.safeParse(x).success))];
  return { ids, invalid: ids.length !== pieces.length };
}
export function restore(
  raw: Shared,
  build: boolean,
  products: { slug: string; categoryId: string }[],
) {
  const { ids, invalid } = sharedIds(raw, build);
  const initial: string[] = [],
    missing: string[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    const c = products.find((p) => p.slug === id)?.categoryId;
    if (
      !c ||
      (build
        ? !Object.hasOwn(slots, c) || seen.has(c)
        : seen.size > 0 && !seen.has(c))
    )
      missing.push(id);
    else {
      seen.add(c);
      initial.push(id);
    }
  }
  return { initial, missing, invalid };
}
