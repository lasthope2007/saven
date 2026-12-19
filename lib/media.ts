import sharp from "sharp";
import { db } from "./db";
export async function upload(f: FormData) {
  const file = f.get("file");
  if (!(file instanceof File) || !file.size) return;
  if (
    file.size > 3000000 ||
    !["image/png", "image/webp", "image/jpeg"].includes(file.type)
  )
    throw Error("image");
  const img = sharp(Buffer.from(await file.arrayBuffer()), {
    limitInputPixels: 18000000,
  });
  const meta = await img.metadata();
  if (
    !["jpeg", "webp", "png"].includes(meta.format) ||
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
  return "/media/" + (await db.media.create({ data: { data } })).id;
}
