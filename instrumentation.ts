export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { hosted, assertCleanCatalog } = await import("./lib/db");
    if (hosted) await assertCleanCatalog();
  }
}
