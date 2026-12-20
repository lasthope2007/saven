"use client";
import { useReady } from "./use-ready";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Copy, Printer, X } from "lucide-react";
import {
  assess,
  evaluateBuild,
  buildLabel,
  profiles,
  slots,
  validSelection,
  type Part,
  type Specs,
} from "@/lib/rules";
import { price, totals } from "@/lib/money";
import { comparison } from "@/lib/metrics";
import { saveSet } from "@/lib/actions";
type Props = {
  catalogOnly: boolean;
  search: string;
  limited: boolean;
  empty: boolean;
  products: Part[];
  categories: { name: string; slug: string; fields: Specs }[];
  rate: string;
  initial: string[];
  build: boolean;
  usage: string;
};
const statuses = {
  ok: "سازگار",
  bad: "ناسازگار",
  warn: "نیاز به بررسی",
  unknown: "اطلاعات ناکافی",
};
export function Planner({
  catalogOnly,
  search,
  limited,
  empty,
  products,
  categories,
  rate,
  initial,
  build,
  usage,
}: Props) {
  const ready = useReady();
  const [chosen, set] = useState(initial),
    [profile, setProfile] = useState(
      profiles.includes(usage) ? usage : profiles[0],
    );
  const [msg, show] = useState(""),
    [only, differences] = useState(false);
  const parts = chosen.flatMap((id) => products.filter((p) => p.slug === id));
  const [filter, select] = useState(parts[0]?.categoryId || "");
  const category = categories.find((c) => c.slug === filter);
  const review = evaluateBuild(parts);
  const { checks, power, recommended } = review;
  const ids = chosen.join(","),
    kind = build ? "BUILD" : "COMPARISON";
  const href =
    (build ? "/builder" : "/compare") +
    "?ids=" +
    ids +
    (build ? "&profile=" + encodeURIComponent(profile) : "");
  function update(list: string[]) {
    set(list);
    if (list.length < 2) differences(false);
    show("");
  }
  function remove(id: string) {
    update(chosen.filter((x) => x !== id));
  }
  const options = products.filter(
    (p) => p.categoryId === filter && !chosen.includes(p.slug),
  );
  const lowest = Math.min(
    ...parts.filter((p) => p.usd).map((p) => Number(p.usd)),
  );
  const rows = Object.entries(category?.fields || {})
    .map(([k, label]) => {
      const values = parts.map((p) => p.specs[k]);
      return { k, label, values, ...comparison(k, values) };
    })
    .sort((a, b) => Number(b.diff) - Number(a.diff));
  const tile = (p: Part) => (
    <div className="option" key={p.slug}>
      <button aria-label={"حذف " + p.name} onClick={() => remove(p.slug)}>
        <X size={18} />
      </button>
      <Link href={"/products/" + p.slug}>
        <Image
          width={104}
          height={104}
          src={p.images[0] || "/whale.svg"}
          unoptimized
          alt=""
        />
        <b dir="auto">{p.name}</b>
      </Link>
      <p>{price(p.usd, rate)}</p>
      {p.usd && <small dir="ltr">${p.usd}</small>}
      {!build &&
        p.usd &&
        Number(p.usd) === lowest &&
        parts.length > 1 &&
        parts.every((i) => i.usd) && <p className="link">کمترین قیمت</p>}
    </div>
  );
  return (
    <>
      <form className="actions panel">
        {ids && <input type="hidden" name="ids" value={ids} />}
        {build && <input type="hidden" name="profile" value={profile} />}
        <label>
          جستجوی محصول
          <input
            name="find"
            defaultValue={search}
            maxLength={100}
            placeholder="نام، مدل یا شناسه"
          />
        </label>
        <button className="pill">جستجو بین محصولات</button>
        {limited && (
          <small>
            ۱۲ نتیجه اول در هر دسته نمایش داده می‌شود. برای موارد بیشتر جستجو
            کنید.
          </small>
        )}
        {empty && (
          <small role="status">
            محصولی پیدا نشد. عبارت جستجو را تغییر دهید.
          </small>
        )}
      </form>
      {build ? (
        <div className="split">
          <div className="panel">
            <h2>انتخاب قطعات</h2>
            <label>
              کاربری
              <select
                disabled={!ready}
                value={profile}
                onChange={(e) => setProfile(e.target.value)}
              >
                {profiles.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            {Object.entries(slots).map(([id, name]) => {
              const available = products.filter((p) => p.categoryId === id);
              return (
                <label key={id}>
                  {name}
                  <select
                    aria-label={name}
                    disabled={!ready || !available.length}
                    value={parts.find((p) => p.categoryId === id)?.slug || ""}
                    onChange={(e) =>
                      update(
                        [
                          ...parts
                            .filter((p) => p.categoryId !== id)
                            .map((p) => p.slug),
                          e.target.value,
                        ].filter(Boolean),
                      )
                    }
                  >
                    <option value="">
                      {available.length ? "بدون انتخاب" : "قطعه‌ای ثبت نشده"}
                    </option>
                    {available.map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.name} · {price(p.usd, rate)}{" "}
                        {p.specs.usage?.split(",").includes(profile) ? "★" : ""}
                      </option>
                    ))}
                  </select>
                </label>
              );
            })}
            <small>★ مطابق کاربری ثبت‌شده در مشخصات</small>
          </div>
          <div>
            <div className="panel">
              <h2>خلاصه سیستم</h2>
              <strong>{totals(parts, rate)}</strong>
              <p>
                توان تخمینی {power ? power + " وات" : "نامشخص"} · منبع پیشنهادی{" "}
                {recommended ? recommended + " وات" : "نامشخص"}
              </p>
              <small>
                توان ثبت‌شده پردازنده و گرافیک انتخابی به اضافه ۸۰ وات برای سایر
                قطعات، با ۳۰٪ حاشیه و گرد کردن رو به بالا تا مضرب ۵۰ وات. این
                برآورد جای بررسی مشخصات سازنده را نمی‌گیرد.
              </small>
              <h2>بررسی سازگاری</h2>
              {parts.length > 0 && (
                <p role="status" className={review.status}>
                  {buildLabel(review)}
                </p>
              )}
              {!checks.length && (
                <p>قطعات بیشتری انتخاب کنید تا امکان بررسی فراهم شود.</p>
              )}
              {checks.map((c) => (
                <p className={"check " + c.state} key={c.label}>
                  {c.label} · {statuses[c.state]}
                </p>
              ))}
              {parts.map((p) =>
                products
                  .filter(
                    (a) =>
                      a.categoryId === p.categoryId &&
                      a.slug !== p.slug &&
                      !assess(parts.map((x) => (x === p ? a : x))).checks.some(
                        (c) => c.state === "bad",
                      ),
                  )
                  .slice(0, 2)
                  .map((a) => (
                    <button
                      key={a.slug}
                      className="link block"
                      onClick={() =>
                        update(chosen.map((i) => (i === p.slug ? a.slug : i)))
                      }
                    >
                      جایگزینی {p.name} با {a.name}
                    </button>
                  )),
              )}
            </div>
            <div className="fields">{parts.map(tile)}</div>
          </div>
        </div>
      ) : (
        <>
          <div className="panel actions">
            <label>
              دسته محصول
              <select
                disabled={!ready}
                value={filter}
                onChange={(e) => {
                  select(e.target.value);
                  update([]);
                }}
              >
                <option value="">انتخاب دسته</option>
                {categories
                  .filter((c) => products.some((p) => p.categoryId === c.slug))
                  .map((c) => (
                    <option value={c.slug} key={c.slug}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              افزودن محصول
              <select
                value=""
                disabled={!ready || parts.length >= 4 || !options.length}
                onChange={(e) => update([...chosen, e.target.value])}
              >
                <option value="">
                  {parts.length >= 4
                    ? "حداکثر چهار محصول"
                    : filter && !options.length
                      ? "گزینه دیگری موجود نیست"
                      : "انتخاب محصول"}
                </option>
                {options.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {!parts.length ? (
            <p className="empty panel">
              برای مقایسه، دو تا چهار محصول از یک دسته انتخاب کنید.
            </p>
          ) : (
            <>
              <div
                className="comparison"
                style={{ "--n": parts.length } as React.CSSProperties}
              >
                {parts.map(tile)}
              </div>
              {parts.length > 1 && (
                <label>
                  <input
                    type="checkbox"
                    checked={only}
                    onChange={(e) => differences(e.target.checked)}
                  />{" "}
                  فقط تفاوت‌ها
                </label>
              )}
              {rows
                .filter((r) => !only || r.diff)
                .map((r) => (
                  <div
                    key={r.k}
                    className={"spec " + (r.diff ? "different" : "")}
                  >
                    <h3>
                      {r.label}
                      {r.gap && (
                        <>
                          {" "}
                          · اختلاف مقادیر ثبت‌شده <bdi>{r.gap}</bdi>
                        </>
                      )}
                      {r.unknown && " · داده ناقص"}
                    </h3>
                    <div
                      className="comparison"
                      style={{ "--n": parts.length } as React.CSSProperties}
                    >
                      {r.values.map((v, i) => (
                        <div key={i}>
                          <small>{parts[i].name}</small>
                          <bdi>{v || "نامشخص"}</bdi>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              {only && !rows.some((r) => r.diff) && (
                <p className="empty panel">
                  در مشخصات ثبت‌شده تفاوتی پیدا نشد.
                </p>
              )}
              {!only && parts.some((p) => p.advantage || p.limitation) && (
                <div className="spec">
                  <h3>مزایا و محدودیت‌ها از نگاه تحریریه</h3>
                  <div
                    className="comparison"
                    style={{ "--n": parts.length } as React.CSSProperties}
                  >
                    {parts.map((p) => (
                      <div key={p.slug}>
                        <b>{p.name}</b>
                        <p>{p.advantage || "ارزیابی نشده"}</p>
                        {p.limitation && <p>محدودیت · {p.limitation}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {!!options.length && parts.length < 4 && (
                <div className="actions">
                  گزینه‌های دیگر{" "}
                  {options.slice(0, 4).map((p) => (
                    <button
                      className="pill"
                      key={p.slug}
                      onClick={() => update([...chosen, p.slug])}
                    >
                      + {p.name}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}
      {validSelection(parts, kind) && (
        <div className="panel actions">
          {!catalogOnly && (
            <form action={saveSet} className="actions">
              <input type="hidden" name="ids" value={ids} />
              <input type="hidden" name="kind" value={kind} />
              <input
                type="hidden"
                name="profile"
                value={build ? profile : ""}
              />
              <label>
                عنوان دلخواه
                <input name="title" maxLength={90} />
              </label>
              <button className="primary">ذخیره در حساب</button>
            </form>
          )}
          <button
            type="button"
            className="pill"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(location.origin + href);
                show("پیوند کپی شد");
              } catch {
                show(location.origin + href);
              }
            }}
          >
            <Copy size={17} />
            اشتراک‌گذاری
          </button>
          <button type="button" className="pill" onClick={() => window.print()}>
            <Printer size={17} />
            چاپ
          </button>
          <span role="status">{msg}</span>
        </div>
      )}
    </>
  );
}
