import { notFound } from "next/navigation";
import { Login } from "@/components/login";
import { Page } from "@/components/ui";
import { mail, google, studioOnly } from "@/lib/auth";
import { catalogOnly, param, site, type Query } from "@/lib/db";
export const metadata = {
  title: studioOnly ? "ورود به استودیو" : "ورود و ثبت‌نام",
  robots: { index: false },
};
export default async function SignIn({
  searchParams,
}: {
  searchParams: Query;
}) {
  if (studioOnly)
    return (
      <Page title="ورود به استودیو ساون">
        <Login studioOnly google={false} email token="" forgot={false} />
      </Page>
    );
  if (catalogOnly) notFound();
  const q = await searchParams,
    local =
      process.env.NODE_ENV === "development" &&
      process.env.LOCAL_MAIL === "yes" &&
      new URL(site).hostname === "localhost" &&
      !mail;
  return (
    <Page title="حساب ساون">
      <Login
        google={google}
        email={mail || local}
        token={param(q.token)}
        forgot={q.mode === "forgot"}
      />
      {local && (
        <p className="narrow">
          حالت توسعه محلی فعال است. پیوند تأیید و بازیابی در فایل محلی توسعه
          ذخیره می‌شود.
        </p>
      )}
      {q.error && <p>اعتبار پیوند یا ورود را بررسی کنید.</p>}
    </Page>
  );
}
