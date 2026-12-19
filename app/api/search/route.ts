import { db, visible } from "@/lib/db";
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 100);
  if (!q) return Response.json([]);
  const filter = { contains: q, mode: "insensitive" as const };
  return Response.json(
    await db.product.findMany({
      where: {
        ...visible,
        OR: [
          { name: filter },
          { summary: filter },
          { category: { name: filter } },
          { brand: { name: filter } },
        ],
      },
      select: { name: true, slug: true },
      take: 6,
    }),
  );
}
