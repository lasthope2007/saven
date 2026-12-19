import { db } from "./db";
/** One atomic fixed window per signed-in actor and operation across app instances. */
export async function withinLimit(
  userId: string,
  operation: "listing" | "report" | "save" | "profile" | "upload",
) {
  const max = { listing: 10, report: 15, save: 180, profile: 20, upload: 80 }[
    operation
  ];
  const key = operation + ":" + userId;
  const [result] = await db.$queryRaw<{ count: number }[]>`
 INSERT INTO "WriteWindow" AS w ("key","startsAt",count) VALUES (${key},CURRENT_TIMESTAMP AT TIME ZONE 'UTC',1)
 ON CONFLICT ("key") DO UPDATE SET
 count=CASE WHEN w."startsAt"<=excluded."startsAt"-interval '1 hour' THEN 1 ELSE w.count+1 END,
 "startsAt"=CASE WHEN w."startsAt"<=excluded."startsAt"-interval '1 hour' THEN excluded."startsAt" ELSE w."startsAt" END
 RETURNING count`;
  return result.count <= max;
}
