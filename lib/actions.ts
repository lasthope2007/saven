"use server";
import { z } from "zod";
import { db, visible } from "./db";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "./auth";
import { validSelection } from "./rules";
import { upload } from "./media";
export async function saveProduct(f: FormData) {
  const { id: userId } = await requireUser();
  const productId = String(f.get("slug"));
  await db.product.findFirstOrThrow({ where: { slug: productId, ...visible } });
  if (f.get("active") === "true")
    await db.saved.deleteMany({ where: { userId, productId } });
  else
    await db.saved.upsert({
      where: { userId_productId: { userId, productId } },
      create: { userId, productId },
      update: {},
    });
  revalidatePath("/", "layout");
}
export async function saveSet(f: FormData) {
  const { id: ownerId } = await requireUser();
  const kind = z.enum(["COMPARISON", "BUILD"]).parse(f.get("kind"));
  const ids = String(f.get("ids")).split(",").slice(0, 20);
  const parts = await db.product.findMany({
    where: { slug: { in: ids }, status: "PUBLISHED" },
  });
  if (parts.length !== ids.length || !validSelection(parts, kind))
    redirect("/account?notice=error");
  await db.selection.create({
    data: {
      kind,
      ownerId,
      profile: String(f.get("profile") || "").slice(0, 100),
      title:
        String(f.get("title") || "")
          .trim()
          .slice(0, 90) || parts.map((p) => p.name).join("، "),
      items: {
        create: ids.map((productId, position) => ({ productId, position })),
      },
    },
  });
  redirect("/account?notice=saved");
}
const short = z.string().trim().min(2).max(120);
const listing = z.object({
  title: short,
  city: short,
  parts: short.max(3000),
  description: short.max(4000),
  price: z.string().regex(/^\d{0,18}$/),
  contact: z.string().max(300).url().startsWith("https://"),
});
export async function personal(f: FormData) {
  const { id: userId } = await requireUser();
  const action = f.get("action"),
    id = String(f.get("id") || "");
  let notice = "saved";
  try {
    if (action === "profile")
      await db.user.update({
        where: { id: userId },
        data: { name: short.parse(f.get("name")) },
      });
    if (action === "removeSet")
      await db.selection.deleteMany({ where: { ownerId: userId, id } });
    if (action === "removeListing")
      await db.listing.deleteMany({ where: { userId, id } });
    if (action === "report") {
      await db.listing.findFirstOrThrow({ where: { id, status: "APPROVED" } });
      await db.report.create({
        data: {
          listingId: id,
          userId,
          reason: short.max(500).parse(f.get("reason")),
        },
      });
      notice = "sent";
    }
    if (action === "listing") {
      const values = listing.parse(Object.fromEntries(f));
      const existing = id
        ? await db.listing.findFirstOrThrow({ where: { userId, id } })
        : null;
      if (
        (await db.listing.count({
          where: { userId, updatedAt: { gt: new Date(Date.now() - 3600000) } },
        })) >= 10
      )
        throw Error("limit");
      const url = await upload(f);
      const data = {
        ...values,
        price: values.price || null,
        userId,
        status: "PENDING" as const,
        feedback: "",
        images: url ? [url] : existing?.images || [],
      };
      if (id) await db.listing.update({ where: { id, userId }, data });
      else await db.listing.create({ data });
      notice = "pending";
    }
  } catch {
    notice = "error";
  }
  redirect("/account?notice=" + notice);
}
