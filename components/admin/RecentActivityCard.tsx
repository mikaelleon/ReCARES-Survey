'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { collection, onSnapshot, type Timestamp } from 'firebase/firestore';
import { UserMinus, UserPlus, UserRoundPen, UserRoundSearch } from 'lucide-react';
import {
  buildAdminActivityFeed,
  type AdminActivityItem,
  type AdminActivityKind,
} from '@/lib/admin/recentActivity';
import type { AdminProfile } from '@/lib/admin/access';
import { getFirestoreDb } from '@/lib/firebase/config';
import { useAuth } from '@/lib/auth/AuthProvider';
import { Button, DelayedLoading } from '@/components/admin/ui';
import { TableSkeleton } from '@/components/ui/Skeleton';

function formatRelative(ms: number, now = Date.now()): string {
  if (!Number.isFinite(ms)) return '—';
  const diffSec = Math.round((now - ms) / 1000);
  if (diffSec < 60) return 'Just now';
  const mins = Math.round(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 14) return `${days}d ago`;
  try {
    return new Date(ms).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

function ActivityIcon({ kind }: { kind: AdminActivityKind }) {
  const props = { size: 14, strokeWidth: 2.2, 'aria-hidden': true as const };
  if (kind === 'access_requested') return <UserRoundSearch {...props} />;
  if (kind === 'account_updated') return <UserRoundPen {...props} />;
  if (kind === 'account_deleted') return <UserMinus {...props} />;
  return <UserPlus {...props} />;
}

/** Admin docs as the feed reads them, skipping bootstrap docs replaced by a signed-in one. */
function toMembers(docs: { id: string; data: () => Record<string, unknown> }[]) {
  const text = (value: unknown) => (typeof value === 'string' ? value : '');
  const time = (value: unknown) => (value as Timestamp | null | undefined) ?? null;
  const superseded = new Set(docs.map((d) => text(d.data().linkedFromDocumentId)).filter(Boolean));
  return docs
    .filter((d) => !superseded.has(d.id))
    .map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        email: text(data.email),
        fullName: text(data.fullName),
        status: data.status as AdminProfile['status'],
        createdAt: time(data.createdAt),
        approvedAt: time(data.approvedAt),
        updatedAt: time(data.updatedAt),
        removedAt: time(data.removedAt),
      } as AdminProfile & { uid: string };
    })
    .filter((row) => ['pending', 'active', 'removed'].includes(row.status));
}

/**
 * Superadmin rail card — account lifecycle events from admins collection.
 */
export function RecentActivityCard({ limit = 5 }: { limit?: number }) {
  const { isSuperadmin } = useAuth();
  // null until the first answer; the saved copy arrives at once, server changes follow.
  const [items, setItems] = useState<AdminActivityItem[] | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isSuperadmin) return;
    const db = getFirestoreDb();
    if (!db) {
      setError(true);
      return;
    }
    setError(false);
    return onSnapshot(
      collection(db, 'admins'),
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.empty && snap.metadata.fromCache) return;
        setItems(buildAdminActivityFeed(toMembers(snap.docs), limit));
      },
      () => setError(true),
    );
  }, [isSuperadmin, limit, attempt]);

  if (!isSuperadmin) return null;

  return (
    <article className="dash-activity" aria-labelledby="dash-activity-title">
      <header className="dash-activity__head">
        <h2 id="dash-activity-title" className="dash-activity__title">
          Recent activity
        </h2>
        <Link href="/admin/members/" className="dash-activity__link">
          View members →
        </Link>
      </header>

      {error ? (
        <div className="dash-activity__empty" role="alert">
          <p>Could not load account activity.</p>
          <Button variant="secondary" size="sm" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </Button>
        </div>
      ) : items === null ? (
        <DelayedLoading
          loading
          skeleton={<TableSkeleton rows={4} />}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      ) : items.length === 0 ? (
        <p className="dash-activity__empty">No account activity yet.</p>
      ) : (
        <ul className="dash-activity__list">
          {items.map((item) => (
            <li key={item.id}>
              <Link href={item.href} className="dash-activity__item">
                <span className={`dash-activity__icon dash-activity__icon--${item.kind}`}>
                  <ActivityIcon kind={item.kind} />
                </span>
                <span className="dash-activity__meta">
                  <span className="dash-activity__label">{item.label}</span>
                  <span className="dash-activity__detail" title={item.detail}>
                    {item.detail}
                  </span>
                  <span className="dash-activity__time">{formatRelative(item.atMs)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
