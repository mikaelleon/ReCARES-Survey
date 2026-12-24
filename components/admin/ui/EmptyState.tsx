import type { ReactNode } from 'react';

/**
 * Loaded, and there is nothing to show: what is empty, why, and the next step.
 * Never a skeleton; those are for loading only (see DelayedLoading).
 */
export function EmptyState({
  title,
  reason,
  action,
  icon,
}: {
  title: string;
  reason: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="adm-empty" role="status">
      {icon ? (
        <span className="adm-empty__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <p className="adm-empty__title">{title}</p>
      <p className="adm-empty__reason">{reason}</p>
      {action}
    </div>
  );
}
