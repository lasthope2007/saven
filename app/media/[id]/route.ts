import { db, visible } from "@/lib/db";
import { current } from "@/lib/auth";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params,
    url = "/media/" + id;
  const u = await current();
  const ok =
    u?.role === "SUPER_ADMIN" ||
    (u?.role === "MODERATOR" &&
      (await db.listing.findFirst({
        where: { images: { has: url } },
        select: { id: true },
      }))) ||
    (await db.product.findFirst({
      where: { ...visible, images: { has: url } },
    })) ||
    (await db.article.findFirst({
      where: { image: url, status: "PUBLISHED" },
    })) ||
    (await db.listing.findFirst({
      where: {
        images: { has: url },
        OR: [{ status: "APPROVED" }, ...(u ? [{ userId: u.id }] : [])],
      },
    }));
  if (!ok) return new Response(null, { status: 404 });
  const img = await db.media.findUnique({ where: { id } });
  return img
    ? new Response(img.data, {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "private, no-store",
        },
      })
    : new Response(null, { status: 404 });
}
