"use client";
import { ArrowRight, ArrowLeft, LayoutGrid } from "lucide-react";
import { useRef, useState, useEffect } from "react";
import Link from "next/link";
export function Slider({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    const observer = new ResizeObserver(() =>
      setOverflow(el.scrollWidth > el.clientWidth + 2),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  function slide(delta: number) {
    const el = ref.current!;
    const w = el.firstElementChild!.getBoundingClientRect().width + 14;
    const max = el.scrollWidth - el.clientWidth;
    let next = el.scrollLeft + w * delta;
    if (next > 2) next = -max;
    if (next < -max - 2) next = 0;
    el.scrollTo({
      left: next,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <div className="slider">
      <div className="controls">
        {overflow && (
          <>
            <button
              aria-label="محصول بعدی"
              className="round"
              onClick={() => slide(-1)}
            >
              <ArrowLeft />
            </button>
            <button
              aria-label="محصول قبلی"
              className="round"
              onClick={() => slide(1)}
            >
              <ArrowRight />
            </button>
          </>
        )}
        <Link className="pill" href="/picks">
          مشاهده همه <LayoutGrid size={16} />
        </Link>
      </div>
      <div className="rail" ref={ref}>
        {children}
      </div>
    </div>
  );
}
