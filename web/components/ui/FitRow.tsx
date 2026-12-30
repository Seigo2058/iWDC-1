"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface FitItem {
  id: string;
  name: string;
  node: ReactNode;
}

const BADGE = "shrink-0 rounded-full bg-[#c82323] px-1 py-0.5 text-[10px] font-medium text-white";

/** One line of as many items as fit its width; the rest are counted in a "+N"
 *  badge. Widths are read from an invisible copy of every item, so the row
 *  follows the screen size, the language and late-loading fonts. */
export function FitRow({ items, className = "" }: { items: FitItem[]; className?: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(items.length);

  useEffect(() => {
    const box = boxRef.current;
    const measure = measureRef.current;
    if (!box || !measure) return;

    const update = () => {
      const widths = Array.from(measure.children, (child) => child.getBoundingClientRect().width);
      // The last child of the copy is the badge.
      const badge = widths.pop() ?? 0;
      const gap = parseFloat(getComputedStyle(measure).columnGap) || 0;
      const room = box.getBoundingClientRect().width;
      // Subpixel rounding must not push out an item that exactly fits.
      const fits = (width: number) => width <= room + 0.5;

      let used = widths.reduce((sum, width) => sum + width + gap, -gap);
      let count = widths.length;
      if (!fits(used)) {
        used = badge;
        for (count = 0; count < widths.length && fits(used + widths[count]! + gap); count++) {
          used += widths[count]! + gap;
        }
      }
      setFit(count);
    };

    // Also reports once on observe, before the first paint.
    const observer = new ResizeObserver(update);
    observer.observe(box);
    observer.observe(measure);
    return () => observer.disconnect();
  }, [items.length]);

  const hidden = items.slice(fit);

  return (
    <div ref={boxRef} className={`relative min-w-0 overflow-hidden ${className}`}>
      <div ref={measureRef} aria-hidden="true" className="invisible absolute flex w-max gap-1.5">
        {items.map((item) => (
          <span key={item.id} className="shrink-0">
            {item.node}
          </span>
        ))}
        <span className={BADGE}>+{items.length}</span>
      </div>
      <ul className="flex items-center gap-1.5">
        {items.slice(0, fit).map((item) => (
          <li key={item.id} title={item.name} className="shrink-0">
            {item.node}
          </li>
        ))}
        {hidden.length > 0 && (
          <li className={BADGE}>
            <span aria-hidden="true">+{hidden.length}</span>
            <span className="sr-only">{hidden.map((item) => item.name).join(", ")}</span>
          </li>
        )}
      </ul>
    </div>
  );
}
