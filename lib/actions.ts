"use server";
import { z } from "zod";
import { db, visible } from "./db";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "./auth";
import { validSelection } from "./rules";
import { prepareFiles, storeFiles, discardFiles } from "./media";
import { withinLimit } from "./write-limit";
import { headers } from "next/headers";
import { auth } from "./auth";
export async function saveProduct(f: FormData) {
  const { id: userId } = await requireUser();
  if (!(await withinLimit(userId, "save"))) redirect("/account?notice=limit");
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
  if (!(await withinLimit(ownerId, "save"))) redirect("/account?notice=limit");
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
  parts: z.string().trim().min(2).max(3000),
  description: z.string().trim().min(2).max(4000),
  price: z.string().regex(/^\d{0,18}$/),
  contact: z.string().max(300).url().startsWith("https://"),
});
export async function personal(f: FormData) {
  const { id: userId } = await requireUser();
  const action = f.get("action"),
    id = String(f.get("id") || "");
  let notice = "saved";
  if (
    (action === "listing" || action === "report" || action === "profile") &&
    !(await withinLimit(userId, action))
  )
    redirect("/account?notice=limit");
  try {
    if (action === "revokeOthers")
      await auth().api.revokeOtherSessions({ headers: await headers() });
    if (action === "profile")
      await db.user.update({
        where: { id: userId },
        data: { name: short.parse(f.get("name")) },
      });
    if (action === "removeSet")
      await db.selection.deleteMany({ where: { ownerId: userId, id } });
    if (action === "removeListing")
      await db.$transaction(async (tx) => {
        const row = await tx.listing.delete({ where: { id, userId } });
        await discardFiles(tx, row.images);
      });
    if (action === "report") {
      await db.listing.findFirstOrThrow({ where: { id, status: "APPROVED" } });
      await db.report.create({
        data: {
          listingId: id,
          userId,
          reason: z.string().trim().min(2).max(500).parse(f.get("reason")),
        },
      });
      notice = "sent";
    }
    if (action === "listing") {
      const values = listing.parse(Object.fromEntries(f));
      const existing = id
        ? await db.listing.findFirstOrThrow({ where: { userId, id } })
        : null;
      const files = await prepareFiles(f, 4);
      await db.$transaction(async (tx) => {
        const old = existing?.images || [];
        const retained = old.filter(
          (url) => !f.getAll("removeImage").includes(url),
        );
        if (files.length + retained.length > 4) throw Error("image");
        const images = [...retained, ...(await storeFiles(tx, files))];
        const data = {
          ...values,
          price: values.price || null,
          userId,
          status: "PENDING" as const,
          feedback: "",
          images,
        };
        if (existing)
          await tx.listing.update({
            where: { id, userId, updatedAt: existing.updatedAt },
            data,
          });
        else await tx.listing.create({ data });
        await discardFiles(
          tx,
          old.filter((url) => !images.includes(url)),
        );
      });
      notice = "pending";
    }
  } catch (e) {
    notice = e instanceof Error && e.message === "image" ? "image" : "error";
  }
  redirect("/account?notice=" + notice);
}
