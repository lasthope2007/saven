import { PrismaClient } from "@prisma/client";
import { environment } from "./environment";
const cache = globalThis as unknown as { db?: PrismaClient };
export const db = cache.db ?? new PrismaClient();
export const { site, hosted, catalogOnly } = environment(process.env);
export const published = {
  status: "PUBLISHED" as const,
  ...(hosted ? { demo: false } : {}),
};
if (process.env.NODE_ENV !== "production") cache.db = db;
export const visible = {
  ...published,
  status: {
    in: ["PUBLISHED", "INCOMPLETE", "UNAVAILABLE"] as (
      "PUBLISHED" | "INCOMPLETE" | "UNAVAILABLE"
    )[],
  },
};
export const publicSet = {
  ownerId: null,
  kind: "BUILD" as const,
  status: "PUBLISHED" as const,
  items: { some: {}, every: { product: published } },
};
export const publicPick = {
  status: "PUBLISHED" as const,
  OR: [{ product: published }, { build: publicSet }],
};
export const setItems = {
  items: { include: { product: true }, orderBy: { position: "asc" as const } },
};
export type Query = Promise<Record<string, string | string[] | undefined>>;
export function param(value: string | string[] | undefined) {
  return typeof value === "string" ? value.trim().slice(0, 512) : "";
}
export async function demoMode() {
  const setting = await db.setting.findUnique({ where: { key: "demo" } });
  if (hosted && setting)
    throw Error("Demo settings detected. Use a clean database.");
  return setting?.value === "yes";
}
export async function preventIndexing() {
  return (
    !hosted ||
    process.env.VERCEL_ENV === "preview" ||
    process.env.SAVEN_ENV === "preview" ||
    (await demoMode())
  );
}
export async function assertCleanCatalog() {
  const [flag, product, event] = await Promise.all([
    db.setting.findUnique({ where: { key: "demo" } }),
    db.product.findFirst({ where: { demo: true }, select: { slug: true } }),
    db.activity.findFirst({ where: { action: "DEMO" }, select: { id: true } }),
  ]);
  if (flag || product || event)
    throw Error("Demo data detected. Select a clean database before release.");
}
