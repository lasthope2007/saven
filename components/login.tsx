"use client";
import { useReady } from "./use-ready";
import { useState } from "react";
async function call(path: string, body: object) {
  const r = await fetch("/api/auth/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw Error();
  return r.json();
}
export function SignOut() {
  const [error, set] = useState(false);
  return (
    <>
      <button
        className="pill"
        onClick={() =>
          call("sign-out", {})
            .then(() => {
              location.replace(location.origin);
            })
            .catch(() => set(true))
        }
      >
        خروج از حساب
      </button>
      {error && "خروج انجام نشد"}
    </>
  );
}
const modes: Record<string, string> = {
  login: "ورود",
  signup: "ثبت‌نام",
  forgot: "بازیابی رمز",
  reset: "تغییر رمز",
};
export function Login({
  studioOnly = false,
  google,
  email,
  token,
  forgot,
}: {
  studioOnly?: boolean;
  google: boolean;
  email: boolean;
  token: string;
  forgot: boolean;
}) {
  const ready = useReady();
  const [mode, set] = useState(token ? "reset" : forgot ? "forgot" : "login"),
    [msg, show] = useState(""),
    [busy, wait] = useState(false);
  function change(next: string) {
    show("");
    set(next);
  }
  async function submit(f: FormData) {
    const { name, email, password } = Object.fromEntries(f);
    wait(true);
    show("");
    try {
      if (mode === "login") {
        const destination = studioOnly ? "/studio" : "/account";
        await call("sign-in/email", {
          email,
          password,
          callbackURL: destination,
        });
        // A session change must also invalidate the shared account header.
        location.replace(new URL(destination, location.origin));
      }
      if (mode === "signup") {
        await call("sign-up/email", {
          email,
          password,
          name,
          callbackURL: "/login",
        });
        show("برای تأیید حساب، پیوند ارسال‌شده به ایمیل را باز کنید.");
      }
      if (mode === "forgot") {
        await call("request-password-reset", {
          email,
          redirectTo: location.origin + "/login",
        });
        show(
          "اگر حسابی با این ایمیل وجود داشته باشد، پیوند بازیابی ارسال می‌شود.",
        );
      }
      if (mode === "reset") {
        await call("reset-password", { token, newPassword: password });
        window.history.replaceState(null, "", "/login");
        set("login");
        show("رمز تغییر کرد. وارد حساب شوید.");
      }
    } catch {
      show(
        studioOnly
          ? "ورود انجام نشد. نام کاربری و رمز عبور را بررسی کنید."
          : "درخواست انجام نشد. اطلاعات، تأیید ایمیل و اعتبار پیوند را بررسی کنید.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <div className="panel narrow">
      {email ? (
        <>
          {!studioOnly && (
            <div className="actions">
              {["login", "signup", "forgot"].map((m) => (
                <button
                  disabled={!ready}
                  key={m}
                  onClick={() => change(m)}
                  className={"pill " + (m === mode ? "selected" : "")}
                >
                  {modes[m]}
                </button>
              ))}
            </div>
          )}
          <form key={mode} action={submit}>
            {mode === "signup" && (
              <label>
                نام نمایشی
                <input
                  name="name"
                  autoComplete="name"
                  minLength={2}
                  maxLength={70}
                  required
                />
              </label>
            )}
            {mode !== "reset" && (
              <label>
                {studioOnly ? "نام کاربری" : "ایمیل"}
                <input
                  type="email"
                  name="email"
                  dir="ltr"
                  autoComplete={studioOnly ? "username" : "email"}
                  required
                />
              </label>
            )}
            {mode !== "forgot" && (
              <label>
                رمز عبور (حداقل ۱۰ نویسه)
                <input
                  type="password"
                  dir="ltr"
                  name="password"
                  minLength={10}
                  maxLength={128}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  required
                />
              </label>
            )}
            <button disabled={!ready || busy} className="primary w-full">
              {busy ? "در حال ارسال…" : modes[mode]}
            </button>
          </form>
        </>
      ) : (
        <p>سرویس ورود با ایمیل هنوز تنظیم نشده است.</p>
      )}
      {google && (
        <button
          className="pill mt-4 w-full"
          onClick={async () => {
            try {
              const { url } = await call("sign-in/social", {
                provider: "google",
                callbackURL: "/account",
              });
              location.assign(url);
            } catch {
              show("اتصال به گوگل انجام نشد.");
            }
          }}
        >
          ورود با گوگل
        </button>
      )}
      <p role="status">{msg}</p>
    </div>
  );
}
