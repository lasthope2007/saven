import "dotenv/config";
import { db } from "../lib/db";
import { categories } from "../lib/categories";

async function initialize() {
  await db.$transaction(
    async (tx) => {
      // Parent rows must precede the children. Never replace an edited category.
      for (const data of categories)
        await tx.category.upsert({
          where: { slug: data.slug },
          update: {},
          create: data,
        });
    },
    { timeout: 30000 },
  );
}
initialize().finally(() => db.$disconnect());
