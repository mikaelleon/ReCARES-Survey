'use client';

import { type ReactNode } from 'react';

/**
 * Sticky top bar. One control row, then a 4px progress track.
 * The row stays a single line: leave, where you are, language and display.
 */
export function StickyProgress({
  children,
  progress,
  label,
}: {
  children: ReactNode;
  progress: number | null;
  label?: string;
}) {
  const value = progress == null ? 0 : Math.min(1, Math.max(0, progress));
  return (
    <div className="sx-topbar">
      <div className="sx-topbar__row">{children}</div>
      {progress == null ? null : (
        <div
          className="sx-track"
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(value * 100)}
        >
          <span className="sx-track__fill" style={{ transform: `scaleX(${value})` }} />
        </div>
      )}
    </div>
  );
}
