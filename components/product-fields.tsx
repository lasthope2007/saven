"use client";
import { useState } from "react";
import { profiles, type Specs } from "@/lib/rules";
import { useReady } from "./use-ready";
import { useFormStatus } from "react-dom";

export function StudioSubmit() {
  const ready = useReady();
  const { pending } = useFormStatus();
  return (
    <button disabled={!ready || pending} className="primary">
      {pending ? "در حال ثبت…" : "ثبت تغییرات"}
    </button>
  );
}

export function ProductFields({
  categories,
  initial,
  specs,
}: {
  categories: { id: string; name: string; fields: Specs }[];
  initial?: string;
  specs: Specs;
}) {
  const [selected, set] = useState(initial || "");
  const ready = useReady();
  const fields = categories.find((c) => c.id === selected)?.fields || {};
  return (
    <>
      {!ready && initial && (
        <input type="hidden" name="categoryId" value={initial} />
      )}
      <label>
        دسته
        <select
          disabled={!ready}
          name="categoryId"
          value={selected}
          onChange={(e) => set(e.target.value)}
          required
        >
          <option value="">انتخاب کنید</option>
          {categories.map((c) => (
            <option value={c.id} key={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      {selected && (
        <fieldset className="panel" key={selected}>
          <legend>ویژگی‌های فنی</legend>
          <small>
            ویژگی نامعلوم را خالی بگذارید. موارد چندگانه را با ویرگول انگلیسی
            جدا کنید.
          </small>
          {Object.entries(fields).map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                name={"spec." + key}
                maxLength={400}
                defaultValue={initial === selected ? specs[key] || "" : ""}
                dir="auto"
              />
              {key === "usage" && <small>{profiles.join(" , ")}</small>}
            </label>
          ))}
        </fieldset>
      )}
    </>
  );
}
