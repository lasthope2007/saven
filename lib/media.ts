import sharp from "sharp";
import type { Prisma } from "@prisma/client";
export const uploadBytes = 3_000_000;
async function encode(file: File) {
  if (
    file.size > uploadBytes ||
    !["image/png", "image/webp", "image/jpeg"].includes(file.type)
  )
    throw Error("image");
  const img = sharp(Buffer.from(await file.arrayBuffer()), {
    limitInputPixels: 18000000,
  });
  const meta = await img.metadata();
  if (
    !["jpeg", "webp", "png"].includes(meta.format) ||
    file.type !== "image/" + meta.format ||
    (meta.pages && meta.pages > 1)
  )
    throw Error("image");
  const data = new Uint8Array(
    await img
      .rotate()
      .resize({
        width: 1440,
        height: 1440,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 86 })
      .toBuffer(),
  );
  return data;
}

export async function prepareFiles(f: FormData, max = 1) {
  const files = f
    .getAll("file")
    .filter((file): file is File => file instanceof File && file.size > 0);
  if (files.length > max || files.reduce((n, x) => n + x.size, 0) > uploadBytes)
    throw Error("image");
  const images: Uint8Array<ArrayBuffer>[] = [];
  try {
    for (const file of files) images.push(await encode(file));
  } catch {
    throw Error("image");
  }
  return images;
}
export async function readMedia(
  tx: Pick<Prisma.TransactionClient, "media">,
  id: string,
) {
  return tx.media.findUnique({ where: { id }, select: { data: true } });
}
export async function storeFiles(
  tx: Prisma.TransactionClient,
  images: Uint8Array<ArrayBuffer>[],
) {
  const urls: string[] = [];
  for (const data of images)
    urls.push(
      "/media/" +
        (await tx.media.create({ data: { data }, select: { id: true } })).id,
    );
  return urls;
}
export async function discardFiles(
  tx: Prisma.TransactionClient,
  urls: string[],
) {
  const ids = urls
    .filter((s) => s.startsWith("/media/"))
    .map((s) => s.slice(7));
  if (ids.length) await tx.media.deleteMany({ where: { id: { in: ids } } });
}
