"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { administer, previewCsv } from "@/lib/studio";
import { useReady } from "./use-ready";
const normalizeLines = (text: string) => text.replace(/\r\n?/g, "\n");
export function Csv({ event }: { event: string }) {
  const [state, check, busy] = useActionState(previewCsv, {
    error: "",
    rows: [],
    raw: "",
  });
  const [input, set] = useState("");
  const ready = useReady();
  return (
    <div className="panel">
      <Link download prefetch={false} className="link" href="/studio/export">
        دریافت CSV قیمت‌های دلاری
      </Link>
      <p>
        ستون اول شناسه محصول، ستون دوم قیمت مثبت دلاری با حداکثر دو رقم اعشار.
        حداکثر ۵۰۰ محصول بدون تکرار.
      </p>
      <form action={check}>
        <input
          type="file"
          accept=".csv"
          aria-label="انتخاب فایل"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) set(f.size > 50000 ? "حجم بیش از حد" : await f.text());
          }}
        />
        <textarea
          disabled={!ready}
          name="csv"
          aria-label="داده قیمت"
          value={input}
          onChange={(e) => set(e.target.value)}
          dir="ltr"
          placeholder="slug,usd"
        />
        <button className="primary" disabled={busy}>
          پیش‌نمایش
        </button>
      </form>
      <p role="status">{state.error}</p>
      {state.raw && normalizeLines(state.raw) === normalizeLines(input) && (
        <form action={administer}>
          <input type="hidden" name="op" value="csv" />
          <input type="hidden" name="event" value={event} />
          <input type="hidden" name="csv" value={state.raw} />
          <table>
            <tbody>
              {state.rows.map((r) => (
                <tr key={r.slug}>
                  <td>{r.slug}</td>
                  <td>{r.usd}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <label>
            <input type="checkbox" name="confirm" required /> تأیید تغییر همه
            ردیف‌ها
          </label>
          <button className="primary">ثبت گروهی</button>
        </form>
      )}
    </div>
  );
}
