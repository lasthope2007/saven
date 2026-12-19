"use client";
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html dir="rtl" lang="fa">
      <body
        style={{
          fontFamily: "Tahoma,sans-serif",
          padding: "10%",
          color: "#0c2054",
          background: "#f1f6ff",
        }}
      >
        <main>
          <h1>ساون در دسترس نیست</h1>
          <p>ارتباط با سرویس برقرار نشد. لطفاً کمی بعد دوباره تلاش کنید.</p>
          <button onClick={reset}>تلاش دوباره</button>
        </main>
      </body>
    </html>
  );
}
