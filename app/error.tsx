"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="empty panel" role="alert">
      دریافت اطلاعات انجام نشد.{" "}
      <button className="pill" onClick={() => reset()}>
        تلاش دوباره
      </button>
    </div>
  );
}
