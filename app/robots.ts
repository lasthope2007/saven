import { site, preventIndexing } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function robots() {
  const demo = await preventIndexing();
  return {
    rules: {
      userAgent: "*",
      disallow: demo ? ["/"] : ["/studio", "/account", "/api/", "/login"],
    },
    sitemap: site + "/sitemap.xml",
  };
}
