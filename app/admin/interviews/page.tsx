'use client';

import { PageHeading } from '@/components/admin/PageHeading';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CountLedger } from '@/components/admin/CountLedger';
import { ConfirmDeleteModal } from '@/components/admin/ConfirmDeleteModal';
import { Button, Checkbox, DelayedLoading, EmptyLayout, Ghost, GhostCard, Select } from '@/components/admin/ui';
import { SkelLine } from '@/components/ui/Skeleton';
import { InterviewAvailabilityCalendar } from '@/components/admin/InterviewAvailabilityCalendar';
import { InterviewBoard } from '@/components/admin/InterviewBoard';
import { computeInterviewKpis, buildInterviewContactsCsv } from '@/lib/admin/interviewAnalytics';
import { downloadCsv } from '@/lib/admin/csvDownload';
import { useInterviewInvites } from '@/lib/admin/useInterviewInvites';
import type { InterviewInviteRow } from '@/lib/firebase/interviewManage';
import { useAuth } from '@/lib/auth/AuthProvider';

const INTERVIEW_SORT = ['Newest first', 'Oldest first', 'Email (A–Z)'];

function InterviewInvitesContent() {
  const { user, can, canTeamOps } = useAuth();
  const {
    rows,
    ready,
    loadError,
    reload,
    error,
    note,
    busyIds,
    markContacted,
    confirm,
    remove,
    removeMany,
    addNote,
  } = useInterviewInvites();
  // Mirrors firestore.rules, so nobody is offered a button that can only fail.
  const canEdit = can('interviewsEdit');
  const canDelete = canTeamOps && can('interviewsDelete');
  const canExport = can('interviewsExport');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [sortBy, setSortBy] = useState('Newest first');
  const [deleteTarget, setDeleteTarget] = useState<InterviewInviteRow | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const errorRef = useRef<HTMLParagraphElement>(null);
  // A row far down the list can fail while the message sits at the top.
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: 'nearest' });
  }, [error]);
  const kpis = useMemo(() => computeInterviewKpis(rows), [rows]);
  const sortedRows = useMemo(() => {
    const list = [...rows];
    list.sort((a, b) => {
      if (sortBy === 'Email (A–Z)') {
        return a.email.toLowerCase().localeCompare(b.email.toLowerCase());
      }
      const cmp = a.submittedAt.localeCompare(b.submittedAt);
      return sortBy === 'Oldest first' ? cmp : -cmp;
    });
    return list;
  }, [rows, sortBy]);

  /** Drop selections for invites that no longer exist (deleted here or elsewhere). */
  useEffect(() => {
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev;
      const live = new Set(rows.map((r) => r.id));
      const next = new Set(Array.from(prev).filter((id) => live.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [rows]);

  const toggleSelected = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const exitSelectMode = () => {
    setSelectMode(false);
    setSelectedIds(new Set());
  };

  const allSelected = sortedRows.length > 0 && selectedIds.size === sortedRows.length;

  const confirmBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setBulkBusy(true);
    const failed = await removeMany(ids);
    setBulkBusy(false);
    setBulkOpen(false);
    setSelectedIds(new Set(failed));
    if (failed.length === 0) setSelectMode(false);
  };

  const handleExport = () => {
    if (rows.length === 0) return;
    downloadCsv('recares-interview-contacts.csv', buildInterviewContactsCsv(rows));
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    const ok = await remove(deleteTarget.id, deleteTarget.email);
    setDeleteBusy(false);
    if (ok) setDeleteTarget(null);
  };

  return (
    <section className="dash-page iv-page" aria-labelledby="admin-interview-title">
      <div className="dash-page__header iv-page__header">
        <PageHeading id="admin-interview-title" title="Interview invites" sub={"Residents who agreed to a follow-up interview. Move each one through outreach, keep notes, and check when people are free."} />
        <div className="dash-page__tools iv-page__tools">
          {canExport ? (
            <Button size="sm" variant="secondary" onClick={handleExport} disabled={rows.length === 0}>
              Export contacts
            </Button>
          ) : null}
          {canDelete ? (
            <Button
              size="sm"
              variant={selectMode ? 'primary' : 'secondary'}
              aria-pressed={selectMode}
              disabled={rows.length === 0}
              onClick={() => (selectMode ? exitSelectMode() : setSelectMode(true))}
            >
              {selectMode ? 'Stop selecting' : 'Select invites'}
            </Button>
          ) : null}
        </div>
      </div>

      {loadError && ready ? (
        <p className="na-error" role="alert">
          {loadError}{' '}
          <Button size="sm" variant="secondary" onClick={reload}>
            Try again
          </Button>
        </p>
      ) : null}

      {loadError && !ready ? (
        <div className="admin-empty" role="alert">
          <p className="admin-empty__title">Interview invites did not load</p>
          <p className="admin-empty__body">{loadError} Check your connection, then try again.</p>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      ) : (
        <DelayedLoading
          loading={!ready}
          onRetry={reload}
          label="Loading interview invites"
          skeleton={
            <>
              <CountLedger ariaLabel="Interview invites summary" label="Invites" total={0} totalNote="" rows={[]} loading />
              <SkelLine size="full" style={{ height: 160 }} />
              <SkelLine size="full" style={{ height: 120 }} />
            </>
          }
        >
      <CountLedger
        ariaLabel="Interview invites summary"
        label="Invites"
        total={kpis.total}
        totalNote="Residents who agreed to be interviewed"
        empty={kpis.total === 0}
        rows={[
          { label: 'Not contacted', value: kpis.notContacted, note: 'no outreach yet' },
          { label: 'Pending', value: kpis.pending, note: 'waiting for a reply' },
          { label: 'Confirmed', value: kpis.confirmed, note: 'date agreed' },
        ]}
      />

      {rows.length > 0 ? (
      <div className="inq-toolbar">
        <div className="inq-toolbar__sort">
          <Select
            label="Sort"
            placeholder={null}
            options={INTERVIEW_SORT}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          />
        </div>
        <div className="inq-toolbar__end">
          <p className="inq-toolbar__count" aria-live="polite">
            {`${rows.length} ${rows.length === 1 ? 'invite' : 'invites'}`}
          </p>
        </div>
      </div>
      ) : null}

      {error && !deleteTarget ? (
        <p ref={errorRef} className="na-error" role="alert">
          {error}
        </p>
      ) : null}
      {note ? (
        <p role="status" className="admin-kanban-note">
          {note}
        </p>
      ) : null}

      {selectMode && canDelete ? (
        <div className="iv-bulk" role="toolbar" aria-label="Bulk actions">
          <Checkbox
            label={`Select all (${sortedRows.length})`}
            checked={allSelected}
            indeterminate={selectedIds.size > 0 && !allSelected}
            onChange={() =>
              setSelectedIds(allSelected ? new Set() : new Set(sortedRows.map((r) => r.id)))
            }
          />
          <span className="iv-bulk__count" aria-live="polite">
            {selectedIds.size} selected
          </span>
          <Button size="sm" variant="quiet" onClick={exitSelectMode}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant="danger"
            className="iv-bulk__delete"
            loading={bulkBusy}
            disabled={selectedIds.size === 0}
            onClick={() => setBulkOpen(true)}
          >
            {selectedIds.size > 0 ? `Delete ${selectedIds.size} selected` : 'Delete selected'}
          </Button>
        </div>
      ) : null}

      {rows.length === 0 ? (
        <EmptyLayout
          title="No interview invites yet"
          reason="Residents who agree to a follow-up interview at the end of the survey appear here."
          action={
            <Button variant="secondary" href="/admin/survey/">
              Open survey control
            </Button>
          }
        >
          <Ghost className="iv-stages">
            {['Not contacted', 'Pending', 'Confirmed'].map((title) => (
              <GhostCard key={title} title={title} rows={2} />
            ))}
          </Ghost>
        </EmptyLayout>
      ) : (
        <InterviewBoard
          selection={
            selectMode && canDelete
              ? { active: true, selected: selectedIds, onToggle: toggleSelected }
              : undefined
          }
          canDelete={canDelete}
          canEdit={canEdit}
          rows={sortedRows}
          busyIds={busyIds}
          error={error}
          status={note}
          onMarkContacted={(id, email) => void markContacted(id, email)}
          onConfirm={(id, email) => void confirm(id, email)}
          onRequestDelete={setDeleteTarget}
          onAddNote={(id, text) =>
            addNote(id, text, user?.uid || '', user?.name || user?.email || 'Team')
          }
        />
      )}

      <section className="iv-avail" aria-label="When people are free">
        <div className="iv-avail__lead">
          <p className="iv-avail__eyebrow">Most often free</p>
          {kpis.topDay ? (
            <p className="iv-avail__slot">
              {kpis.topDay.label}
              {kpis.topTime ? `, ${kpis.topTime.label.toLowerCase()}` : ''}
            </p>
          ) : (
            <p className="iv-avail__slot iv-avail__slot--none">—</p>
          )}
          <p className="iv-avail__note">
            {kpis.topDay
              ? `${kpis.topDay.count} of ${kpis.total} invites prefer ${kpis.topDay.label}`
              : 'Appears once invites come in'}
          </p>
        </div>
        <InterviewAvailabilityCalendar rows={rows} />
      </section>
        </DelayedLoading>
      )}

      <ConfirmDeleteModal
        open={bulkOpen}
        title={`Delete ${selectedIds.size} interview ${selectedIds.size === 1 ? 'invite' : 'invites'}?`}
        body="Permanently removes these contacts from Firestore. This cannot be undone."
        busy={bulkBusy}
        confirmLabel={`Delete ${selectedIds.size} ${selectedIds.size === 1 ? 'invite' : 'invites'}`}
        onCancel={() => {
          if (!bulkBusy) setBulkOpen(false);
        }}
        onConfirm={() => void confirmBulkDelete()}
      />
      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title={`Delete invite for ${deleteTarget?.email || 'this person'}?`}
        body="Permanently removes this interview opt-in from Firestore, including contact notes. This cannot be undone."
        busy={deleteBusy}
        confirmLabel="Delete invite"
        error={deleteTarget ? error : null}
        onCancel={() => {
          if (!deleteBusy) setDeleteTarget(null);
        }}
        onConfirm={() => void confirmDelete()}
      />
    </section>
  );
}

/**
 * Interview Invites — pipeline first, compact prefs, availability calendar.
 */
export default function AdminInterviewsPage() {
  const { can } = useAuth();
  const canInterview = can('interviewInvites');

  return (
    <>
      {canInterview ? (
        <InterviewInvitesContent />
      ) : (
        <section className="dash-page" aria-labelledby="admin-interview-title">
          <div className="dash-page__header">
            <PageHeading id="admin-interview-title" title="Interview invites" sub={"Residents who agreed to a follow-up interview. Move each one through outreach, keep notes, and check when people are free."} />
          </div>
          <p className="na-error" role="alert">
            You do not have permission to view interview invites. Ask a superadmin if you need
            access.
          </p>
        </section>
      )}
    </>
  );
}
