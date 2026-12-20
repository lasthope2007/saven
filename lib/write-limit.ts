import { db } from "./db";
import { createHmac, createHash } from "node:crypto";
export function searchBucket(headers: Headers) {
  const address = process.env.VERCEL
    ? headers.get("x-vercel-forwarded-for")?.split(",")[0].trim()
    : null;
  if (!address) return "shared";
  // Bounded counters across serverless instances. Never store raw addresses.
  const digest = process.env.BETTER_AUTH_SECRET
    ? createHmac("sha256", process.env.BETTER_AUTH_SECRET)
    : createHash("sha256").update(
        String(Math.floor(Date.now() / 86400000)) + ":",
      );
  return digest.update(address).digest("hex").slice(0, 5);
}
/** One atomic fixed window per signed-in actor and operation across app instances. */
export async function withinLimit(
  userId: string,
  operation: "listing" | "report" | "save" | "profile" | "upload" | "search",
) {
  const max = {
    listing: 10,
    report: 15,
    save: 180,
    profile: 20,
    upload: 80,
    search: 90,
  }[operation];
  const key = operation + ":" + userId;
  const seconds = operation === "search" ? 60 : 3600;
  const [result] = await db.$queryRaw<{ count: number }[]>`
 INSERT INTO "WriteWindow" AS w ("key","startsAt",count) VALUES (${key},CURRENT_TIMESTAMP AT TIME ZONE 'UTC',1)
 ON CONFLICT ("key") DO UPDATE SET
 count=CASE WHEN w."startsAt"<=excluded."startsAt"-make_interval(secs => ${seconds}::int) THEN 1 ELSE w.count+1 END,
 "startsAt"=CASE WHEN w."startsAt"<=excluded."startsAt"-make_interval(secs => ${seconds}::int) THEN excluded."startsAt" ELSE w."startsAt" END
 RETURNING count`;
  return result.count <= max;
}
