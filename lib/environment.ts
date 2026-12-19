type Env = Record<string, string | undefined>;
const loopback = (hostname: string) =>
  ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
function url(value?: string) {
  try {
    return new URL(value || "");
  } catch {
    return null;
  }
}
export function environment(e: Env) {
  const localBuild =
    e.SAVEN_ENV === "local" && !e.VERCEL && e.NODE_ENV === "production";
  const hosted =
    Boolean(e.VERCEL) ||
    e.SAVEN_ENV === "production" ||
    e.SAVEN_ENV === "preview" ||
    (e.NODE_ENV === "production" && !localBuild);
  const origin = url(e.BETTER_AUTH_URL);
  const runtime = url(e.DATABASE_URL),
    direct = url(e.DIRECT_URL);
  if (
    localBuild &&
    (!loopback(origin?.hostname || "") ||
      !loopback(runtime?.hostname || "") ||
      !loopback(direct?.hostname || ""))
  )
    throw Error(
      "SAVEN_ENV=local requires explicit loopback origin and databases",
    );
  if (!hosted)
    return { hosted, site: origin?.origin || "http://localhost:3000" };
  const errors: string[] = [];
  if (
    !origin ||
    origin.protocol !== "https:" ||
    loopback(origin.hostname) ||
    !origin.hostname.includes(".") ||
    origin.hostname.endsWith(".localhost") ||
    /^\d+\.\d+\.\d+\.\d+$/.test(origin.hostname) ||
    origin.origin !== e.BETTER_AUTH_URL
  )
    errors.push(
      "BETTER_AUTH_URL must be a public HTTPS origin without path or trailing slash",
    );
  for (const [key, u] of [
    ["DATABASE_URL", runtime],
    ["DIRECT_URL", direct],
  ] as const)
    if (
      !u ||
      !["postgres:", "postgresql:"].includes(u.protocol) ||
      loopback(u.hostname) ||
      !["require", "verify-ca", "verify-full"].includes(
        u.searchParams.get("sslmode") || "",
      )
    )
      errors.push(key + " must use remote PostgreSQL with TLS");
  if (
    runtime &&
    direct &&
    (runtime.pathname !== direct.pathname ||
      runtime.hostname.replace(/-pooler\./, ".") !== direct.hostname ||
      direct.hostname.includes("-pooler.") ||
      (runtime.searchParams.get("schema") || "public") !==
        (direct.searchParams.get("schema") || "public"))
  )
    errors.push(
      "Match runtime and direct database branch, database and schema",
    );
  if ((e.BETTER_AUTH_SECRET?.trim().length || 0) < 32)
    errors.push(
      "Set a dedicated random BETTER_AUTH_SECRET of at least 32 characters",
    );
  for (const key of [
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "RESEND_API_KEY",
    "EMAIL_FROM",
  ])
    if (!e[key]?.trim()) errors.push("Configure " + key);
  if (
    e.LOCAL_MAIL === "yes" ||
    e.ALLOW_LOCAL_SEED === "yes" ||
    e.SAVEN_QA === "1"
  )
    errors.push("Unset local mail, seed and QA flags");
  if (errors.length) throw Error("SAVEN configuration — " + errors.join(" · "));
  return { hosted, site: origin!.origin };
}
