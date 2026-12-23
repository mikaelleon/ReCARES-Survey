'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { parseSubmittedAt } from '@/lib/admin/dateRange';
import type { SampleRecord } from '@/lib/admin/sampleResponses';
import { formatSubmissionLabel } from '@/lib/admin/submissionLabel';

/**
 * The survey stores a date without a time, so those read as whole days
 * ("Today", "3d ago") instead of inventing hours.
 */
function formatSubmitted(value: string, now = new Date()): string {
  const submittedMs = parseSubmittedAt(value);
  if (!Number.isFinite(submittedMs)) return '—';
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const startOfDay = (ms: number) => new Date(ms).setHours(0, 0, 0, 0);
  const days = Math.round((startOfDay(now.getTime()) - startOfDay(submittedMs)) / 86_400_000);
  if (!dateOnly && days <= 1) {
    const mins = Math.round((now.getTime() - submittedMs) / 60_000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    if (mins < 48 * 60) return `${Math.round(mins / 60)}h ago`;
  }
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 14) return `${days}d ago`;
  return new Date(submittedMs).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Latest individual responses — the panel beside the Dashboard charts.
 */
export function RecentSubmissionsTable({
  records,
  limit = 5,
}: {
  records: SampleRecord[];
  limit?: number;
}) {
  const recent = useMemo(
    () =>
      [...records]
        .sort(
          (a, b) =>
            b.submittedAt.localeCompare(a.submittedAt) ||
            (b.submissionNumber ?? 0) - (a.submissionNumber ?? 0),
        )
        .slice(0, limit),
    [records, limit],
  );

  return (
    <aside className="dash-recent-panel" aria-labelledby="dash-recent-title">
      <header className="dash-recent-panel__head">
        <h2 id="dash-recent-title" className="dash-recent-panel__title">
          Recent submissions
        </h2>
        <Link href="/admin/responses/?tab=individual" className="dash-recent-panel__link">
          View all →
        </Link>
      </header>

      {recent.length === 0 ? (
        <p className="dash-recent-panel__empty">No submissions in this range yet.</p>
      ) : (
        <ul className="dash-recent-panel__list">
          {recent.map((record) => {
            const label = formatSubmissionLabel(
              record.submissionNumber ?? 0,
              record.phase || 'Phase unknown',
            );
            return (
              <li key={record.id}>
                <Link
                  href={`/admin/responses/?tab=individual&responseId=${encodeURIComponent(record.id)}`}
                  className="dash-recent-panel__item"
                  title={`Open ${label}`}
                >
                  <span className="dash-recent-panel__dot" aria-hidden="true" />
                  <span className="dash-recent-panel__meta">
                    <span className="dash-recent-panel__label">{label}</span>
                    <span className="dash-recent-panel__sub">
                      {formatSubmitted(record.submittedAt)} ·{' '}
                      {record.status === 'partial' ? 'Partial' : 'Complete'}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
