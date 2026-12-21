import { betterAuth } from "better-auth";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { db, site, hosted, catalogOnly } from "./db";
import { studioEnabled } from "./environment";
export const studioOnly = studioEnabled(process.env);
import { can, recentAdminSession } from "./rules";
export const google = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
);
export const mail = Boolean(
  process.env.RESEND_API_KEY && process.env.EMAIL_FROM,
);
async function send(to: string, url: string, subject: string) {
  if (!mail) {
    if (
      process.env.NODE_ENV === "development" &&
      process.env.LOCAL_MAIL === "yes" &&
      new URL(site).hostname === "localhost"
    ) {
      const fs = await import("node:fs/promises");
      await fs.mkdir(".local", { recursive: true });
      await fs.writeFile(
        process.env.SAVEN_QA === "1"
          ? ".local/qa-mail.json"
          : ".local/last-mail.json",
        JSON.stringify({ to, url, subject }),
      );
      return;
    }
    throw Error("Email unconfigured");
  }
  const result = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + process.env.RESEND_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to,
      subject,
      text: subject + "\n" + url,
    }),
  });
  if (!result.ok) throw Error("Email unavailable");
}
function createAuth() {
  if (catalogOnly && !studioOnly) notFound();
  if (!process.env.BETTER_AUTH_SECRET)
    throw Error("Configure BETTER_AUTH_SECRET");
  return betterAuth({
    appName: "SAVEN",
    baseURL: site,
    advanced: {
      useSecureCookies: hosted || site.startsWith("https:"),
      ipAddress: {
        ipAddressHeaders: process.env.VERCEL ? ["x-vercel-forwarded-for"] : [],
      },
    },
    secret: process.env.BETTER_AUTH_SECRET,
    database: prismaAdapter(db, { provider: "postgresql" }),
    emailAndPassword: {
      disableSignUp: studioOnly,
      enabled:
        studioOnly ||
        mail ||
        (process.env.NODE_ENV === "development" &&
          process.env.LOCAL_MAIL === "yes" &&
          new URL(site).hostname === "localhost"),
      minPasswordLength: 10,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) =>
        send(user.email, url, "بازیابی رمز ساون"),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      sendVerificationEmail: async ({ user, url }) =>
        send(user.email, url, "تأیید ایمیل ساون"),
    },
    socialProviders:
      google && !studioOnly
        ? {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID!,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            },
          }
        : {},
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 6 },
        "/sign-up/email": { window: 60, max: 4 },
        "/request-password-reset": { window: 60, max: 3 },
      },
    },
    session: studioOnly
      ? { expiresIn: 30 * 60, disableSessionRefresh: true }
      : { expiresIn: 7 * 86400, updateAge: 86400 },
    databaseHooks: {
      session: {
        create: {
          before: async (row) => {
            const u = await db.user.findUnique({ where: { id: row.userId } });
            if (
              !u ||
              u.suspended ||
              (studioOnly && (!u.emailVerified || u.role !== "SUPER_ADMIN"))
            )
              return false;
          },
          after: async (row) => {
            const u = await db.user.findUnique({ where: { id: row.userId } });
            if (u && u.role !== "USER")
              await db.activity.create({
                data: { actorId: u.id, action: "LOGIN", target: u.id },
              });
          },
        },
      },
    },
  });
}
let instance: ReturnType<typeof createAuth>;
export const auth = () => (instance ??= createAuth());
export async function current() {
  if (catalogOnly && !studioOnly) return null;
  if (!process.env.BETTER_AUTH_SECRET || !process.env.DATABASE_URL) return null;
  const s = await auth().api.getSession({ headers: await headers() });
  if (!s || (studioOnly && !recentAdminSession(s.session.createdAt)))
    return null;
  return db.user.findFirst({
    where: {
      id: s.user.id,
      emailVerified: true,
      suspended: false,
      ...(studioOnly ? { role: "SUPER_ADMIN" as const } : {}),
    },
  });
}
export async function requireUser(
  level: "user" | "moderate" | "admin" = "user",
  fresh = false,
) {
  if (catalogOnly && (!studioOnly || level === "user")) notFound();
  const u = await current();
  if (!u) redirect("/login");
  if (!can(u.role, level)) redirect("/account?notice=denied");
  if (fresh) {
    const active = await auth().api.getSession({ headers: await headers() });
    if (
      !active ||
      active.user.id !== u.id ||
      !recentAdminSession(active.session.createdAt)
    )
      redirect(studioOnly ? "/login" : "/account?notice=reauth");
  }
  return u;
}
