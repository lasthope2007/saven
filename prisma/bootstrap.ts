import "dotenv/config";
import { db } from "../lib/db";
async function bootstrap() {
  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  if (!email) throw Error("Set SUPER_ADMIN_EMAIL first");
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(170173)`;
    if (await tx.activity.findUnique({ where: { id: "initial-admin" } }))
      return;
    if (await tx.user.count({ where: { role: "SUPER_ADMIN" } }))
      throw Error("An administrator already exists");
    const user = await tx.user.findFirstOrThrow({
      where: { email, emailVerified: true, suspended: false },
    });
    await tx.user.update({
      where: { id: user.id },
      data: { role: "SUPER_ADMIN" },
    });
    await tx.session.deleteMany({ where: { userId: user.id } });
    await tx.activity.create({
      data: { id: "initial-admin", action: "BOOTSTRAP", target: user.id },
    });
  });
}
bootstrap().finally(() => db.$disconnect());
