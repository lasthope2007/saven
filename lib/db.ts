import { PrismaClient } from "@prisma/client";
import { environment } from "./environment";
const cache = globalThis as unknown as { db?: PrismaClient };
export const db = cache.db ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") cache.db = db;
export const visible = {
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
  items: { some: {}, every: { product: { status: "PUBLISHED" as const } } },
};
export const publicPick = {
  status: "PUBLISHED" as const,
  OR: [{ product: { status: "PUBLISHED" as const } }, { build: publicSet }],
};
export const setItems = {
  items: { include: { product: true }, orderBy: { position: "asc" as const } },
};
export type Query = Promise<Record<string, string | string[] | undefined>>;
export function param(value: string | string[] | undefined) {
  return typeof value === "string" ? value.trim().slice(0, 512) : "";
}
export const { site, hosted } = environment(process.env);
