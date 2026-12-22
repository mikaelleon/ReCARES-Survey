'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Longest the close transition runs (see .sx-reveal in styles/survey-ux-fields.css). */
const CLOSE_MS = 190;

/**
 * Opens and closes a follow-up (an "Other" text box, a question that one answer opens) with a height and
 * opacity transition, so nothing below it jumps. It stays mounted while closing so it can animate out, and
 * is inert while closed so its fields cannot be reached. Content already open on first render shows at once.
 */
export function Reveal({ open, children, className }: { open: boolean; children: ReactNode; className?: string }) {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(open);
  const last = useRef<ReactNode>(children);
  if (open) last.current = children;

  useEffect(() => {
    if (open) {
      setMounted(true);
      // Two frames: the closed state must be painted once, or the browser has nothing to transition from.
      let second = 0;
      const first = requestAnimationFrame(() => {
        second = requestAnimationFrame(() => setShown(true));
      });
      return () => {
        cancelAnimationFrame(first);
        cancelAnimationFrame(second);
      };
    }
    setShown(false);
    const timer = window.setTimeout(() => setMounted(false), CLOSE_MS + 40);
    return () => window.clearTimeout(timer);
  }, [open]);

  if (!mounted) return null;
  const closed = shown ? {} : { inert: '' };
  return (
    <div className={`sx-reveal${className ? ` ${className}` : ''}`} data-open={shown ? '' : undefined}>
      <div className="sx-reveal__inner" {...(closed as Record<string, string>)}>
        {open ? children : last.current}
      </div>
    </div>
  );
}
