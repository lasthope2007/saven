import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { prepareFiles, uploadBytes } from "../lib/media";
test("image validation, quantity, aggregate size and WebP output", async () => {
  const bytes = await sharp({
    create: { width: 1500, height: 10, channels: 3, background: "white" },
  })
    .png()
    .toBuffer();
  const image = new File([new Uint8Array(bytes)], "photo.png", {
    type: "image/png",
  });
  const form = (...files: File[]) => {
    const f = new FormData();
    for (const file of files) f.append("file", file);
    return f;
  };
  const [encoded] = await prepareFiles(form(image));
  const meta = await sharp(encoded).metadata();
  assert.equal(meta.format, "webp");
  assert.equal(meta.width, 1440);
  await assert.rejects(prepareFiles(form(image, image)), /image/);
  await assert.rejects(
    prepareFiles(form(new File([image], "wrong.jpg", { type: "image/jpeg" }))),
    /image/,
  );
  const large = new File([new Uint8Array(uploadBytes)], "large.png", {
    type: "image/png",
  });
  await assert.rejects(prepareFiles(form(large, image), 2), /image/);
  assert.equal((await prepareFiles(form(image, image), 2)).length, 2);
});
