import "dotenv/config";
import { assertCleanCatalog, db, hosted } from "../lib/db";
async function verify() {
  if (!hosted)
    throw Error("Select SAVEN_ENV=production or preview for release checks");
  await assertCleanCatalog();
  const [categories, rate, admin, product] = await Promise.all([
    db.category.count(),
    db.exchangeRate.count(),
    db.user.count({
      where: { role: "SUPER_ADMIN", emailVerified: true, suspended: false },
    }),
    db.product.count({
      where: { status: "PUBLISHED", demo: false, usd: { not: null } },
    }),
  ]);
  if (!categories || !rate || !admin || !product)
    throw Error(
      "Verify categories, exchange rate, verified administrator and priced published products",
    );
  console.log(
    "Configuration and catalog preflight passed. Hosted workflows still require signoff.",
  );
}
verify().finally(() => db.$disconnect());
