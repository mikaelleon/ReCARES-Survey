'use client';

import { LayoutGrid, List, Rows3, Table2, ArrowUpDown } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CountLedger } from '@/components/admin/CountLedger';
import { PageHeading } from '@/components/admin/PageHeading';
import { ConfirmDeleteModal } from '@/components/admin/ConfirmDeleteModal';
import { InquiryCards } from '@/components/admin/inquiries/InquiryCards';
import { InquiryList, InquiryTable } from '@/components/admin/inquiries/InquiryRows';
import { InquirySkeleton } from '@/components/admin/inquiries/InquirySkeleton';
import {
  INQUIRY_VIEW_MODES,
  SORT_FROM,
  SORT_NEWEST,
  SORT_OLDEST,
  SORT_OPTIONS,
  filterLabel,
  senderLabel,
  statusFromFilter,
  type InquiryViewMode,
} from '@/components/admin/inquiries/inquiryMeta';
import { Button, DelayedLoading, EmptyState, SearchField, Select } from '@/components/admin/ui';
import { ViewSwitcher, type ViewOption } from '@/components/ui/ViewSwitcher';
import { useViewMode } from '@/lib/admin/useViewMode';
import { useAuth } from '@/lib/auth/AuthProvider';
import {
  deleteInquiry,
  updateInquiryStatus,
  watchInquiries,
  type InquiryRow,
} from '@/lib/firebase/inquiryManage';
import { confirmWrite } from '@/lib/firebase/interviewManage';
import { messageForFirestoreWriteError } from '@/lib/firebase/writeErrors';
import type { InquiryStatus } from '@/survey/schema';

const VIEW_STORAGE_KEY = 'recares.admin.inquiries.view';
const NOTE_MS = 6000;
const QUEUED =
  'Not confirmed by the server yet. The change is waiting on this device and will send when the connection returns.';

function failure(err: unknown, fallback: string): string {
  return messageForFirestoreWriteError(err, fallback, { resourceHint: 'inquiries' });
}

const VIEW_OPTIONS: ViewOption<InquiryViewMode>[] = [
  { id: 'table', label: 'Table', icon: <Table2 size={16} aria-hidden="true" /> },
  { id: 'comfortable', label: 'Comfortable', icon: <LayoutGrid size={16} aria-hidden="true" /> },
  { id: 'compact', label: 'Compact', icon: <Rows3 size={16} aria-hidden="true" /> },
  { id: 'list', label: 'List', icon: <List size={16} aria-hidden="true" /> },
];

function InquiryInboxContent() {
  const [rows, setRows] = useState<InquiryRow[]>([]);
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [filter, setFilter] = useState('All');
  const [sortBy, setSortBy] = useState(SORT_NEWEST);
  const [query, setQuery] = useState('');
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set());
  const [deleteTarget, setDeleteTarget] = useState<InquiryRow | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [mode, setMode] = useViewMode<InquiryViewMode>(
    VIEW_STORAGE_KEY,
    INQUIRY_VIEW_MODES,
    'table',
    'list',
  );

  // A live listener: the saved copy paints first, then the server's changes arrive quietly.
  useEffect(() => {
    setLoadError(null);
    const fail = () => setLoadError('Could not load inquiries from Firestore.');
    try {
      return watchInquiries((next) => {
        setRows(next);
        setReady(true);
      }, fail);
    } catch {
      fail();
      return undefined;
    }
  }, [attempt]);

  const reload = () => setAttempt((n) => n + 1);

  useEffect(() => {
    if (!note || note === QUEUED) return;
    const timer = window.setTimeout(() => setNote(null), NOTE_MS);
    return () => window.clearTimeout(timer);
  }, [note]);

  /** Search first, so the status chip counts always describe what the search matches. */
  const searched = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((r) => `${r.name} ${r.email} ${r.message}`.toLowerCase().includes(needle));
  }, [rows, query]);

  const counts = useMemo(() => {
    const tally: Record<string, number> = { All: searched.length, New: 0, 'In progress': 0, Resolved: 0 };
    for (const r of searched) tally[filterLabel(r.status)] += 1;
    return tally;
  }, [searched]);

  const shown = useMemo(() => {
    const wanted = statusFromFilter(filter);
    const list = wanted === 'all' ? [...searched] : searched.filter((r) => r.status === wanted);
    list.sort((a, b) => {
      if (sortBy === SORT_FROM) {
        return senderLabel(a).toLowerCase().localeCompare(senderLabel(b).toLowerCase());
      }
      const cmp = a.createdMs - b.createdMs;
      return sortBy === SORT_OLDEST ? cmp : -cmp;
    });
    return list;
  }, [searched, filter, sortBy]);

  const setBusy = (id: string, on: boolean) =>
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const setStatus = async (row: InquiryRow, status: InquiryStatus) => {
    const fallback = 'Could not update that inquiry.';
    setBusy(row.id, true);
    setError(null);
    setNote(null);
    try {
      const outcome = await confirmWrite(
        () => updateInquiryStatus(row.id, status),
        (late) => setError(failure(late, fallback)),
      );
      setNote(
        outcome === 'saved'
          ? `Marked ${row.email || 'inquiry'} as ${filterLabel(status).toLowerCase()}.`
          : QUEUED,
      );
    } catch (err) {
      setError(failure(err, fallback));
    } finally {
      setBusy(row.id, false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const fallback = 'Could not delete that inquiry.';
    setDeleteBusy(true);
    setDeleteError(null);
    setError(null);
    setNote(null);
    try {
      const outcome = await confirmWrite(
        () => deleteInquiry(deleteTarget.id),
        (late) => setError(failure(late, fallback)),
      );
      setNote(
        outcome === 'saved'
          ? `Deleted inquiry from ${deleteTarget.email || deleteTarget.name || 'unknown sender'}.`
          : QUEUED,
      );
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(failure(err, fallback));
    } finally {
      setDeleteBusy(false);
    }
  };

  const handlers = {
    busyIds,
    locked: deleteBusy,
    onStatus: (row: InquiryRow, status: InquiryStatus) => void setStatus(row, status),
    onDelete: (row: InquiryRow) => {
      setDeleteError(null);
      setDeleteTarget(row);
    },
  };

  const clearFilters = () => {
    setQuery('');
    setFilter('All');
  };

  /** Ledger rows are the status filter; selecting the active one clears it. */
  const toggleFilter = (label: string) => setFilter((current) => (current === label ? 'All' : label));
  const ledgerRows = ['New', 'In progress', 'Resolved'].map((label) => ({
    label,
    value: counts[label] ?? 0,
    note: label === 'New' ? 'not answered yet' : label === 'In progress' ? 'being handled' : 'answered',
    active: filter === label,
    onSelect: () => toggleFilter(label),
  }));

  const renderResults = () => {
    if (rows.length === 0) {
      return (
        <EmptyState
          title="No inquiries yet"
          reason="Messages sent through the contact form on the resident homepage appear here."
          action={<Button href="/#contact">Open contact form</Button>}
        />
      );
    }
    if (shown.length === 0) {
      return (
        <EmptyState
          title={query.trim() ? `No inquiries match “${query.trim()}”` : `No ${filter.toLowerCase()} inquiries`}
          reason={`Nothing fits the current search or status. There are ${rows.length} inquiries in total.`}
          action={
            <Button variant="secondary" onClick={clearFilters}>
              Clear search and filter
            </Button>
          }
        />
      );
    }
    if (mode === 'table') {
      return (
        <InquiryTable rows={shown} total={rows.length} sortBy={sortBy} onSort={setSortBy} {...handlers} />
      );
    }
    if (mode === 'list') return <InquiryList rows={shown} {...handlers} />;
    return <InquiryCards rows={shown} variant={mode} {...handlers} />;
  };

  return (
    <section className="dash-page inquiries-page" aria-labelledby="inquiries-title">
      <div className="dash-page__header">
        <PageHeading id="inquiries-title" title="Inquiries" sub={"Messages from the homepage contact form. Reply from your own email, then set a status so the team knows where each one stands."} />
      </div>

      {loadError && ready ? (
        <div className="adm-actions" role="alert">
          <p className="na-error">{loadError}</p>
          <Button size="sm" variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      ) : null}

      {loadError && !ready ? (
        <EmptyState
          title="Inquiries did not load"
          reason={`${loadError} Check your connection, then try again.`}
          action={<Button onClick={reload}>Try again</Button>}
        />
      ) : (
        <DelayedLoading
          loading={!ready}
          onRetry={reload}
          label="Loading inquiries"
          skeleton={
            <>
              <CountLedger ariaLabel="Inquiries summary" label="Inquiries" total={0} totalNote="" rows={[]} loading />
              <InquirySkeleton mode={mode} />
            </>
          }
        >
      {/* With no messages at all, the empty state stands alone: no dashed summary, nothing to search. */}
      {rows.length > 0 ? (
        <>
      <CountLedger
        ariaLabel="Inquiries summary"
        label="Inquiries"
        total={counts.All ?? 0}
        totalNote={
          filter === 'All'
            ? 'Messages from the homepage contact form'
            : `Showing ${filter.toLowerCase()} only. Select it again to see all`
        }
        rows={ledgerRows}
      />

      <div className="adm-bar">
        <div className="inq-toolbar adm-toolbar adm-onerow" role="search">
          <SearchField
            ariaLabel="Search name, email or message"
            placeholder="Search name, email or message"
            value={query}
            onChange={setQuery}
          />
          <div className="inq-toolbar__sort">
            <Select label="Sort" hideLabel icon={ArrowUpDown} placeholder={null} options={SORT_OPTIONS} value={sortBy} onChange={(e) => setSortBy(e.target.value)} />
          </div>
          <ViewSwitcher label="Inquiry view" value={mode} options={VIEW_OPTIONS} onChange={setMode} />
        </div>
      </div>
        </>
      ) : null}

      <div className="inq-notes">
        {note ? (
          <p role="status" className="inq-note">
            {note}
          </p>
        ) : null}
        {error ? (
          <p className="inq-note inq-note--error" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      {renderResults()}
        </DelayedLoading>
      )}

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title={`Delete inquiry from ${deleteTarget?.email || deleteTarget?.name || 'this person'}?`}
        body="Permanently removes this homepage contact message from Firestore. This cannot be undone."
        busy={deleteBusy}
        confirmLabel="Delete inquiry"
        error={deleteError}
        onCancel={() => {
          if (deleteBusy) return;
          setDeleteTarget(null);
          setDeleteError(null);
        }}
        onConfirm={() => void confirmDelete()}
      />
    </section>
  );
}

export default function AdminInquiriesPage() {
  const { canTeamOps } = useAuth();

  return (
    <>
      {canTeamOps ? (
        <InquiryInboxContent />
      ) : (
        <section className="dash-page" aria-labelledby="inquiries-title">
          <div className="dash-page__header">
            <PageHeading id="inquiries-title" title="Inquiries" sub={"Messages from the homepage contact form. Reply from your own email, then set a status so the team knows where each one stands."} />
          </div>
          <EmptyState
            title="No access to inquiries"
            reason="Advisers cannot view the public inbox. Ask a proponent or superadmin to forward a message."
            action={<Button href="/admin/reviews/">Open reviews</Button>}
          />
        </section>
      )}
    </>
  );
}
