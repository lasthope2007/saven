// Explicit first administrator provisioning only. No public registration path.
import { randomUUID } from "node:crypto";
import { db, assertCleanCatalog } from "../lib/db";
import { studioEnabled } from "../lib/environment";

async function provision() {
  const env = process.env;
  if (
    !studioEnabled(env) ||
    !env.NEON_PROJECT_ID ||
    env.VERCEL_GIT_REPO_OWNER !== "lasthope2007" ||
    env.VERCEL_GIT_REPO_SLUG !== "saven" ||
    env.VERCEL_GIT_COMMIT_REF !== "main" ||
    (env.VERCEL_PROJECT_ID &&
      env.VERCEL_PROJECT_ID !== "prj_c2Kcjz80ksvxqkX4e3RFYiTIxPEF") ||
    !new URL(env.DATABASE_URL!).hostname.endsWith(".neon.tech") ||
    process.argv[2] !== env.VERCEL_GIT_COMMIT_SHA ||
    !process.argv[2]
  )
    throw Error();
  // The local provisioning tool supplies only the reserved login ID and scrypt hash.
  const input = env.SAVEN_INITIAL_ADMIN?.match(
    /^([a-z0-9]{20}@studio\.saven\.invalid)\|([a-f0-9]{32}:[a-f0-9]{128})$/,
  );
  if (!input) throw Error();
  const [, email, password] = input;
  await assertCleanCatalog();
  await db.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(170173)`;
      if (
        (await tx.activity.findUnique({ where: { id: "initial-admin" } })) ||
        (await tx.user.count({
          where: { OR: [{ role: "SUPER_ADMIN" }, { email }] },
        }))
      )
        throw Error();
      const id = randomUUID();
      await tx.user.create({
        data: {
          id,
          email,
          name: "مدیر ساون",
          emailVerified: true,
          role: "SUPER_ADMIN",
          accounts: {
            create: {
              id: randomUUID(),
              providerId: "credential",
              accountId: id,
              password,
            },
          },
        },
      });
      await tx.activity.create({
        data: { id: "initial-admin", action: "BOOTSTRAP", target: id },
      });
      const verified = await tx.user.findUniqueOrThrow({
        where: { id },
        select: {
          role: true,
          suspended: true,
          emailVerified: true,
          accounts: {
            select: { accountId: true, providerId: true, password: true },
          },
        },
      });
      const [credential] = verified.accounts;
      if (
        verified.role !== "SUPER_ADMIN" ||
        verified.suspended ||
        !verified.emailVerified ||
        credential?.accountId !== id ||
        credential.providerId !== "credential" ||
        credential.password !== password
      )
        throw Error();
    },
    { timeout: 15000 },
  );
  console.log("SAVEN first Studio administrator committed and verified.");
}
provision()
  .catch(() => {
    console.error(
      "SAVEN administrator provisioning stopped. Check target, configuration and existing admin state.",
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
