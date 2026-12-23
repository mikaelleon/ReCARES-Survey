'use client';

import { WifiOff } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { SkelLine, TableSkeleton } from '@/components/ui/Skeleton';
import { useDelayedLoading } from '@/lib/ui/useDelayedLoading';

/** "You're offline / this is slow" with a retry. */
export function ConnectionNotice({
  kind,
  onRetry,
}: {
  kind: 'offline' | 'slow';
  onRetry?: () => void;
}) {
  return (
    <div className="adm-connection" role="status">
      <WifiOff size={20} aria-hidden="true" />
      <p>
        <strong>{kind === 'offline' ? 'You’re offline.' : 'This is taking longer than usual.'}</strong>{' '}
        {kind === 'offline'
          ? 'Reconnect to load this screen.'
          : 'Your connection looks slow. It will appear as soon as it arrives.'}
      </p>
      <Button variant="secondary" size="sm" onClick={onRetry ?? (() => window.location.reload())}>
        Try again
      </Button>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="adm-page-skel">
      <SkelLine size="md" style={{ height: 28, maxWidth: 280 }} />
      <TableSkeleton rows={6} />
    </div>
  );
}

/**
 * Renders children once `loading` is false. Before that: nothing for ~400ms, then the skeleton,
 * then (slow or offline) a notice with retry above it. Pass `loading={!haveData}` so a background
 * refresh never hides what is already on screen.
 */
export function DelayedLoading({
  loading,
  skeleton,
  onRetry,
  label = 'Loading',
  delayMs,
  slowMs,
  children,
}: {
  loading: boolean;
  skeleton?: ReactNode;
  onRetry?: () => void;
  label?: string;
  delayMs?: number;
  slowMs?: number;
  children?: ReactNode;
}) {
  const phase = useDelayedLoading(loading, { delayMs, slowMs });
  if (phase === 'done') return <>{children}</>;
  if (phase === 'wait') return <div aria-busy="true" />;
  return (
    <div className="adm-delayed" aria-busy="true">
      {phase === 'offline' || phase === 'slow' ? (
        <ConnectionNotice kind={phase} onRetry={onRetry} />
      ) : (
        <span className="visually-hidden" role="status">
          {label}
        </span>
      )}
      {skeleton ?? <PageSkeleton />}
    </div>
  );
}
