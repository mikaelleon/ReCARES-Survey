'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * Width for an SVG chart so its text stays at real pixel size on a phone.
 * A fixed viewBox shrinks everything (a 12px label becomes ~6px at 330px wide);
 * drawing at the container's own width keeps labels readable. Falls back to
 * `max` until measured (and in print/hidden containers that measure 0).
 */
export function useChartWidth(max = 640, min = 300) {
  const [el, setEl] = useState<HTMLElement | null>(null);
  const [width, setWidth] = useState(max);
  const ref = useCallback((node: HTMLElement | null) => setEl(node), []);

  useEffect(() => {
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setWidth(Math.round(Math.max(min, Math.min(max, w))));
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [el, max, min]);

  return [ref, width] as const;
}
