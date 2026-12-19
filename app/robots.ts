import { site, db } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function robots() {
  const demo = await db.setting.findUnique({ where: { key: "demo" } });
  return {
    rules: {
      userAgent: "*",
      disallow: demo ? ["/"] : ["/studio", "/account", "/api/", "/login"],
    },
    sitemap: site + "/sitemap.xml",
  };
}
