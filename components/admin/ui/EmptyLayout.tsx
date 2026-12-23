import type { ReactNode } from 'react';

/**
 * A loaded-but-empty screen: the reason and the next step, then a still outline of what will
 * appear. The outline never animates, so it cannot be mistaken for the loading skeleton.
 */
export function EmptyLayout({
  title,
  reason,
  action,
  children,
}: {
  title: string;
  reason: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="empty-layout">
      <div className="empty-layout__notice" role="status">
        <div>
          <p className="empty-layout__title">{title}</p>
          <p className="empty-layout__reason">{reason}</p>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

/** Decorative placeholders only, hidden from assistive tech. */
export function Ghost({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`ghost${className ? ` ${className}` : ''}`} aria-hidden="true">
      {children}
    </div>
  );
}

/** One outlined card: an optional real heading over placeholder rows. */
export function GhostCard({ title, rows = 3 }: { title?: string; rows?: number }) {
  return (
    <div className="ghost-card">
      {title ? <p className="ghost-card__title">{title}</p> : <span className="ghost-bar ghost-bar--title" />}
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="ghost-row">
          <span className="ghost-bar" />
          <span className="ghost-bar ghost-bar--short" />
        </div>
      ))}
    </div>
  );
}
