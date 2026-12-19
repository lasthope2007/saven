"use server";
import { z } from "zod";
import { db, published } from "./db";
import { featuredPair } from "./discovery";
import { requireUser } from "./auth";
import { validSelection, evaluateBuild, profiles } from "./rules";
import { part } from "./catalog";
import { Prisma } from "@prisma/client";
import { withinLimit } from "./write-limit";
import { parseSpecs, slug, csv } from "./validate";
import { changePrices } from "./pricing";
import { prepareFiles, storeFiles, discardFiles } from "./media";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
const text = z.string().trim().min(1);
const status = z.enum([
  "PUBLISHED",
  "ARCHIVED",
  "DRAFT",
  "INCOMPLETE",
  "UNAVAILABLE",
]);
const operations = [
  "products",
  "categories",
  "brands",
  "prices",
  "articles",
  "picks",
  "builds",
  "moderate",
  "reports",
  "users",
  "settings",
  "csv",
] as const;
export async function administer(f: FormData) {
  const op = z.enum(operations).parse(f.get("op"));
  const { id: actorId } = await requireUser(
    ["moderate", "reports"].includes(op) ? "moderate" : "admin",
    ["users", "settings", "csv", "prices"].includes(op),
  );
  const v = (key: string) => String(f.get(key) || "").trim();
  const read = (key: string, max = 200) => text.max(max).parse(v(key));
  const id = v("id");
  const list = (key: string) => [
    ...new Set(
      v(key)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];
  const confirmed = f.has("confirm");
  let notice = "saved";
  try {
    if (
      (id || ["csv", "users", "prices", "moderate", "reports"].includes(op)) &&
      !confirmed
    )
      throw Error("confirm");
    if (op === "prices" || op === "csv") {
      const event = z.string().uuid().parse(v("event"));
      await changePrices(
        actorId,
        event,
        op === "csv"
          ? { prices: csv(v("csv")) }
          : v("rate")
            ? { rate: v("rate") }
            : { prices: [{ slug: slug.parse(v("slug")), usd: v("usd") }] },
      );
    } else {
      if (
        ["products", "articles"].includes(op) &&
        f.get("file") instanceof File &&
        !(await withinLimit(actorId, "upload"))
      )
        throw Error("limit");
      if (
        id &&
        ["products", "articles", "categories"].includes(op) &&
        id !== v("slug")
      )
        throw Error("id");
      const files = ["products", "articles"].includes(op)
        ? await prepareFiles(f, op === "products" ? 6 : 1)
        : [];
      await db.$transaction(async (tx) => {
        if (op === "users")
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(170173)`;
        await tx.user.findFirstOrThrow({
          where: {
            id: actorId,
            emailVerified: true,
            suspended: false,
            role:
              op === "moderate" || op === "reports"
                ? { in: ["SUPER_ADMIN", "MODERATOR"] }
                : "SUPER_ADMIN",
          },
        });
        const uploaded = await storeFiles(tx, files);
        let target = id || v("slug") || v("name") || op;
        switch (op) {
          case "categories": {
            const key = slug.parse(v("slug")),
              fields = parseSpecs(v("fields"));
            const parentId = v("parentId") || null;
            if (parentId) {
              if (parentId === key) throw Error();
              await tx.category.findFirstOrThrow({
                where: { slug: parentId, parentId: null },
              });
              if (await tx.category.count({ where: { parentId: key } }))
                throw Error();
            }
            const existing = await tx.product.findMany({
              where: { categoryId: key },
              select: { specs: true },
            });
            for (const p of existing)
              parseSpecs(JSON.stringify(p.specs), fields);
            const data = { name: read("name"), parentId, fields };
            if (id) await tx.category.update({ where: { slug: key }, data });
            else await tx.category.create({ data: { slug: key, ...data } });
            break;
          }
          case "brands": {
            const name = read("name");
            if (id) await tx.brand.update({ where: { id }, data: { name } });
            else await tx.brand.create({ data: { name } });
            break;
          }
          case "products": {
            const key = slug.parse(v("slug")),
              categoryId = read("categoryId");
            const category = await tx.category.findUniqueOrThrow({
              where: { slug: categoryId },
            });
            const prev = await tx.product.findUnique({ where: { slug: key } });
            if (
              prev &&
              prev.categoryId !== categoryId &&
              (await tx.selectionItem.count({ where: { productId: key } }))
            )
              throw Error();
            const old = prev?.images || [];
            const images = f.has("clear")
              ? []
              : old.filter((i) => !f.getAll("removeImage").includes(i));
            if (images.length + uploaded.length > 6) throw Error("image");
            const entered = Object.fromEntries(
              [...f.entries()]
                .filter(([k, v]) => k.startsWith("spec.") && String(v).trim())
                .map(([k, v]) => [k.slice(5), v]),
            );
            const data = {
              name: read("name"),
              model: read("model"),
              brandId: read("brandId"),
              categoryId,
              summary: read("summary", 500),
              body: v("body").slice(0, 20000),
              seo: v("seo").slice(0, 320),
              status: status.parse(v("status")),
              specs: parseSpecs(
                v("specs") || JSON.stringify(entered),
                category.fields,
              ),
              images: [...uploaded, ...images],
            };
            if (id) await tx.product.update({ where: { slug: key }, data });
            else await tx.product.create({ data: { slug: key, ...data } });
            await discardFiles(
              tx,
              old.filter((i) => !images.includes(i)),
            );
            break;
          }
          case "articles": {
            const key = slug.parse(v("slug"));
            const image = uploaded[0];
            if (id && (image || f.has("clear"))) {
              const old = await tx.article.findUniqueOrThrow({
                where: { slug: key },
                select: { image: true },
              });
              if (old.image) await discardFiles(tx, [old.image]);
            }
            const data = {
              title: read("title"),
              category: read("category"),
              body: read("body", 80000),
              seo: v("seo").slice(0, 320),
              tags: list("tags"),
              status: status.parse(v("status")),
              image: image || (f.has("clear") ? null : undefined),
            };
            const products = list("products").map((slug) => ({ slug }));
            if (id)
              await tx.article.update({
                where: { slug: key },
                data: { ...data, products: { set: products } },
              });
            else
              await tx.article.create({
                data: {
                  ...data,
                  slug: key,
                  authorId: actorId,
                  products: { connect: products },
                },
              });
            break;
          }
          case "builds": {
            const ids = list("products"),
              parts = await tx.product.findMany({
                where: {
                  slug: { in: ids },
                  status: v("status") === "PUBLISHED" ? "PUBLISHED" : undefined,
                },
              });
            if (
              parts.length !== ids.length ||
              !validSelection(parts, "BUILD") ||
              !profiles.includes(v("profile"))
            )
              throw Error();
            if (
              v("status") === "PUBLISHED" &&
              !evaluateBuild(parts.map(part)).publishable
            )
              throw Error("incompatible");
            const data = {
              title: read("title"),
              profile: read("profile"),
              notes: read("notes", 6000),
              budget: v("budget").slice(0, 200) || null,
              strengths: v("strengths").slice(0, 1000) || null,
              limits: v("limits").slice(0, 1000) || null,
              alternatives: v("alternatives").slice(0, 1000) || null,
              performance: v("performance").slice(0, 1000) || null,
              source: v("performance")
                ? z
                    .string()
                    .url()
                    .max(500)
                    .startsWith("https://")
                    .parse(v("source"))
                : null,
              status: status.parse(v("status")),
            };
            const create = ids.map((productId, position) => ({
              productId,
              position,
            }));
            const row = id
              ? await tx.selection.update({
                  where: { id, ownerId: null, kind: "BUILD" },
                  data: { ...data, items: { deleteMany: {}, create } },
                })
              : await tx.selection.create({
                  data: { ...data, kind: "BUILD", items: { create } },
                });
            target = row.id;
            break;
          }
          case "picks": {
            const productId = v("productId") || null,
              buildId = v("buildId") || null;
            if (!!productId === !!buildId) throw Error();
            if (buildId)
              await tx.selection.findFirstOrThrow({
                where: { id: buildId, ownerId: null, kind: "BUILD" },
              });
            const data = {
              productId,
              buildId,
              title: read("title"),
              audience: read("audience"),
              budget: read("budget"),
              reason: read("reason", 3000),
              limits: read("limits", 1000),
              alternatives: read("alternatives", 1000),
              status: status.parse(v("status")),
            };
            target = (
              id
                ? await tx.pick.update({ where: { id }, data })
                : await tx.pick.create({ data })
            ).id;
            break;
          }
          case "moderate": {
            const state = z
              .enum(["APPROVED", "REJECTED", "CHANGES", "ARCHIVED"])
              .parse(v("state"));
            await tx.listing.update({
              where: { id, updatedAt: new Date(read("version")) },
              data: { status: state, feedback: v("feedback").slice(0, 1000) },
            });
            target = id + " " + state;
            break;
          }
          case "reports":
            await tx.report.update({ where: { id }, data: { resolved: true } });
            break;
          case "users": {
            if (actorId === id) throw Error();
            const role = z
                .enum(["SUPER_ADMIN", "MODERATOR", "USER"])
                .parse(v("role")),
              suspended = f.has("suspend");
            await tx.user.update({
              where: { id, emailVerified: true },
              data: { role, suspended },
            });
            await tx.session.deleteMany({ where: { userId: id } });
            target = id + " " + role + (suspended ? " suspended" : " active");
            break;
          }
          case "settings":
            if (v("featuredComparison")) {
              const ids = list("featuredComparison");
              if (
                ids.length !== 2 ||
                !featuredPair(
                  v("featuredComparison"),
                  await tx.product.findMany({
                    where: { ...published, slug: { in: ids } },
                    select: { slug: true, categoryId: true },
                  }),
                ).length
              )
                throw Error("comparison");
            }
            for (const key of [
              "headline",
              "contact",
              "seo",
              "currency",
              "featuredComparison",
            ]) {
              const value = v(key).slice(0, key === "headline" ? 35 : 320);
              await tx.setting.upsert({
                where: { key },
                create: { key, value },
                update: { value },
              });
            }
            break;
        }
        await tx.activity.create({ data: { actorId, action: op, target } });
      });
    }
  } catch (e) {
    notice =
      e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002"
        ? "duplicate"
        : e instanceof Error &&
            ["rate", "limit", "image", "incompatible", "comparison"].includes(
              e.message,
            )
          ? e.message
          : e instanceof SyntaxError ||
              (e instanceof Error && e.message === "fields")
            ? "specs"
            : "error";
  }
  revalidatePath("/", "layout");
  redirect("/studio?tab=" + op + "&notice=" + notice);
}
export async function previewCsv(
  _: { error: string; raw: string; rows: { slug: string; usd: string }[] },
  f: FormData,
) {
  await requireUser("admin");
  const raw = String(f.get("csv") || "");
  try {
    const rows = csv(raw);
    const known = await db.product.findMany({
      where: { slug: { in: rows.map((r) => r.slug) } },
      select: { slug: true },
    });
    const unknown = rows.find((r) => !known.some((k) => k.slug === r.slug));
    if (unknown) throw Error("محصول ناشناس " + unknown.slug);
    return { rows, raw, error: "" };
  } catch (e) {
    return {
      rows: [],
      raw: "",
      error:
        e instanceof Error && /^[آ-ی]/.test(e.message)
          ? e.message
          : "بررسی فایل انجام نشد.",
    };
  }
}
