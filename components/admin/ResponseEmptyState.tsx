'use client';

import { Inbox, RefreshCw, SearchX, TriangleAlert, CalendarX } from 'lucide-react';
import { Button, EmptyState } from '@/components/admin/ui';

type EmptyKind = 'filtered' | 'empty' | 'error' | 'range';

/**
 * Empty states: truly empty, date range with nothing in it, filter miss, and load error.
 * Every state says what happened and offers the next action.
 */
export function ResponseEmptyState({
  kind,
  onReset,
  detail,
}: {
  kind: EmptyKind;
  /** Retry (error), clear filters (filtered) or widen the range (range). */
  onReset?: () => void;
  /** Error: the specific reason. Filtered: the search and filters that matched nothing. */
  detail?: string;
}) {
  if (kind === 'error') {
    return (
      <EmptyState
        icon={<TriangleAlert size={28} />}
        title="Could not load responses"
        reason={detail ?? 'Something went wrong while loading. Check your connection, then try again.'}
        action={
          onReset ? (
            <Button onClick={onReset} icon={<RefreshCw size={16} aria-hidden="true" />}>
              Try again
            </Button>
          ) : null
        }
      />
    );
  }

  if (kind === 'empty') {
    return (
      <EmptyState
        icon={<Inbox size={28} />}
        title="No responses yet"
        reason="When residents submit the survey, their answers and totals appear here."
        action={<Button href="/admin/dashboard/">Go to dashboard</Button>}
      />
    );
  }

  if (kind === 'range') {
    return (
      <EmptyState
        icon={<CalendarX size={28} />}
        title="No responses in this date range"
        reason="Responses exist, but none were submitted in the selected range."
        action={onReset ? <Button onClick={onReset}>Show all time</Button> : null}
      />
    );
  }

  return (
    <EmptyState
      icon={<SearchX size={28} />}
      title="No responses match"
      reason={detail ? `Nothing matches ${detail}.` : 'Try a different search or clear the filters.'}
      action={onReset ? <Button onClick={onReset}>Clear filters</Button> : null}
    />
  );
}
