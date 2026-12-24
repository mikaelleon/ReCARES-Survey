'use client';

import { ArrowUpDown, CircleDot, Target, TriangleAlert, type LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CountLedger } from '@/components/admin/CountLedger';
import { CommentForm, type ReviewNoteOption } from '@/components/admin/reviews/CommentForm';
import styles from '@/components/admin/reviews/styles';
import { ThreadList } from '@/components/admin/reviews/ThreadList';
import { ThreadPanel } from '@/components/admin/reviews/ThreadPanel';
import { ConfirmDeleteModal } from '@/components/admin/ConfirmDeleteModal';
import { Button, DelayedLoading, EmptyState, Select, Switch } from '@/components/admin/ui';
import { SkelLine, TableSkeleton } from '@/components/ui/Skeleton';
import { canCreateRootFeedback, type AdminRole } from '@/lib/admin/access';
import { useSurveyWindow } from '@/lib/admin/useSurveyWindow';
import { useAuth } from '@/lib/auth/AuthProvider';
import {
  SEVERITY_RANK,
  STATUS_LABELS,
  TARGET_LABELS,
  createComment,
  createReply,
  deleteComment,
  setThreadStatus,
  subscribeFeedback,
  subscribeFeedbackForTarget,
  updateComment,
  type FeedbackAuthor,
  type FeedbackComment,
  type FeedbackSeverity,
  type FeedbackStatus,
  type FeedbackTargetType,
  type RootCommentInput,
} from '@/lib/firebase/adviserFeedback';
import { questionTitle, subscribeNotes } from '@/lib/firebase/findingNotes';
import { useQueryParam } from '@/lib/navigation/useQueryParam';

const SEVERITY_FILTERS = ['All severities', 'Suggestion', 'Required fix', 'Approved'];
const TARGET_FILTERS = ['All targets', 'Note', 'Question', 'Instrument'];
const SORTS = ['Newest', 'Oldest', 'Severity', 'Most replies'];

function statusFromFilter(label: string): FeedbackStatus | 'all' {
  if (label === 'Open') return 'open';
  if (label === 'Addressed') return 'addressed';
  if (label === 'Resolved') return 'resolved';
  return 'all';
}

function severityFromFilter(label: string): FeedbackSeverity | 'all' {
  if (label === 'Suggestion') return 'suggestion';
  if (label === 'Required fix') return 'required_fix';
  if (label === 'Approved') return 'approved';
  return 'all';
}

function targetFromFilter(label: string): FeedbackTargetType | 'all' {
  if (label === 'Note') return 'note';
  if (label === 'Question') return 'question';
  if (label === 'Instrument') return 'instrument';
  return 'all';
}

function authorFrom(user: {
  uid: string;
  email: string;
  name?: string;
  role: AdminRole | null;
}): FeedbackAuthor | null {
  if (user.role !== 'admin' && user.role !== 'adviser' && user.role !== 'superadmin') return null;
  const name = (user.name || user.email || 'Staff').trim().slice(0, 120);
  return { uid: user.uid, name: name || 'Staff', role: user.role };
}

/**
 * Review inbox. Pass `fixedTarget` to embed the same thread UI on a finding note.
 */
export function ReviewInbox({
  fixedTarget,
  compact = false,
}: {
  fixedTarget?: { targetType: FeedbackTargetType; targetId: string; label?: string };
  compact?: boolean;
}) {
  const { user, isSuperadmin } = useAuth();
  const { config } = useSurveyWindow();
  const threadParam = useQueryParam('thread');
  const role = user?.role ?? null;
  const canStart = canCreateRootFeedback(role);
  const fixedId = fixedTarget?.targetId ?? '';

  const [comments, setComments] = useState<FeedbackComment[]>([]);
  const [haveData, setHaveData] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [notes, setNotes] = useState<ReviewNoteOption[]>([]);
  const [notesLoading, setNotesLoading] = useState(!fixedTarget);
  const [notesError, setNotesError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState('All statuses');
  const [severityFilter, setSeverityFilter] = useState('All severities');
  const [targetFilter, setTargetFilter] = useState('All targets');
  const [sortBy, setSortBy] = useState('Newest');
  const [mineOnly, setMineOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  /** True after a tap on a thread row; on a phone the thread sits below the list, so bring it into view. */
  const pickedByTap = useRef(false);
  const [busy, setBusy] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<FeedbackComment | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  /** Full-page: composer collapsed so the inbox stays above the fold. Compact keeps it open. */
  const [composerOpen, setComposerOpen] = useState(compact);

  const uid = user?.uid;
  useEffect(() => {
    if (!uid) return;
    setError(null);
    const onRows = (rows: FeedbackComment[]) => {
      setComments(rows);
      setHaveData(true);
      setError(null);
    };
    return fixedId
      ? subscribeFeedbackForTarget(fixedId, onRows, setError)
      : subscribeFeedback(onRows, setError);
  }, [uid, fixedId, reloadKey]);

  useEffect(() => {
    if (!uid || fixedId) {
      setNotesLoading(false);
      return;
    }
    const unsub = subscribeNotes(
      (rows) => {
        setNotes(rows.map((row) => ({ id: row.id, title: row.title })));
        setNotesError(null);
        setNotesLoading(false);
      },
      (message) => {
        setNotesError(message);
        setNotesLoading(false);
      },
    );
    return () => unsub();
  }, [uid, fixedId, reloadKey]);

  const noteTitle = useMemo(() => {
    const map = new Map(notes.map((note) => [note.id, note.title]));
    return map;
  }, [notes]);

  const targetLabelFor = (row: FeedbackComment) => {
    if (fixedTarget && row.targetId === fixedTarget.targetId && fixedTarget.label) {
      return fixedTarget.label;
    }
    if (row.targetType === 'note') return noteTitle.get(row.targetId) || 'Finding note';
    if (row.targetType === 'question') return questionTitle(row.targetId);
    return `Instrument ${row.targetId}`;
  };

  const replyCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of comments) {
      if (!row.parentId) continue;
      counts.set(row.parentId, (counts.get(row.parentId) ?? 0) + 1);
    }
    return counts;
  }, [comments]);

  const roots = useMemo(() => {
    const status = statusFromFilter(statusFilter);
    const severity = severityFromFilter(severityFilter);
    const target = fixedTarget ? fixedTarget.targetType : targetFromFilter(targetFilter);
    let list = comments.filter((row) => {
      if (row.parentId) return false;
      if (fixedTarget && (row.targetType !== fixedTarget.targetType || row.targetId !== fixedTarget.targetId)) {
        return false;
      }
      if (status !== 'all' && row.status !== status) return false;
      if (severity !== 'all' && row.severity !== severity) return false;
      if (!fixedTarget && target !== 'all' && row.targetType !== target) return false;
      if (mineOnly && user && row.authorUid !== user.uid) return false;
      return true;
    });
    list = [...list];
    list.sort((a, b) => {
      if (sortBy === 'Oldest') return a.createdAtMs - b.createdAtMs;
      if (sortBy === 'Severity') {
        const rankA = a.severity ? SEVERITY_RANK[a.severity] : 9;
        const rankB = b.severity ? SEVERITY_RANK[b.severity] : 9;
        if (rankA !== rankB) return rankA - rankB;
        return b.updatedAtMs - a.updatedAtMs;
      }
      if (sortBy === 'Most replies') {
        const countA = replyCounts.get(a.id) ?? a.replyCount;
        const countB = replyCounts.get(b.id) ?? b.replyCount;
        if (countA !== countB) return countB - countA;
        return b.updatedAtMs - a.updatedAtMs;
      }
      return b.updatedAtMs - a.updatedAtMs;
    });
    return list;
  }, [
    comments,
    statusFilter,
    severityFilter,
    targetFilter,
    sortBy,
    mineOnly,
    user,
    fixedTarget,
    replyCounts,
  ]);

  const allRoots = useMemo(
    () =>
      comments.filter(
        (row) =>
          !row.parentId &&
          (!fixedTarget ||
            (row.targetType === fixedTarget.targetType && row.targetId === fixedTarget.targetId)),
      ),
    [comments, fixedTarget],
  );

  // Open a linked thread once; later updates must not pull the reader back to it.
  const openedThread = useRef<string | null>(null);
  useEffect(() => {
    if (!threadParam || fixedTarget || openedThread.current === threadParam) return;
    if (!allRoots.some((row) => row.id === threadParam)) return;
    openedThread.current = threadParam;
    setSelectedId(threadParam);
  }, [threadParam, allRoots, fixedTarget]);

  useEffect(() => {
    if (!compact || selectedId || threadParam) return;
    if (roots.length === 1) setSelectedId(roots[0]?.id ?? null);
  }, [compact, selectedId, threadParam, roots]);

  // The open thread stays open when a status change or filter drops it from the list.
  const selected = allRoots.find((row) => row.id === selectedId) ?? null;

  useEffect(() => {
    if (!pickedByTap.current || !selectedId) return;
    pickedByTap.current = false;
    if (compact || !window.matchMedia('(max-width: 900px)').matches) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    panelRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }, [selectedId, compact]);
  const replies = useMemo(() => {
    if (!selected) return [];
    return comments
      .filter((row) => row.parentId === selected.id)
      .sort((a, b) => a.createdAtMs - b.createdAtMs || a.id.localeCompare(b.id));
  }, [comments, selected]);

  const approved =
    fixedTarget?.targetType === 'note' && allRoots.some((row) => row.severity === 'approved');

  const author = user ? authorFrom(user) : null;
  const instrumentId = config.instrumentVersion || 'v1';
  const lockedNotes: ReviewNoteOption[] = fixedTarget
    ? [{ id: fixedTarget.targetId, title: fixedTarget.label || 'Finding note' }]
    : notes;

  const run = async (work: () => Promise<void>, success: string) => {
    if (!author) throw new Error('Sign in again before commenting.');
    setBusy(true);
    setBanner(null);
    setActionError(null);
    try {
      await work();
      setBanner(success);
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = (input: RootCommentInput) =>
    run(async () => {
      if (!author) return;
      const id = await createComment(input, author, {
        noteIds:
          input.targetType === 'note'
            ? (lockedNotes ?? []).map((note) => note.id)
            : undefined,
      });
      setSelectedId(id);
      if (!compact) setComposerOpen(false);
    }, 'Review comment saved.');

  const handleReply = (parentId: string, comment: string) =>
    run(async () => {
      if (!author) return;
      await createReply(parentId, comment, author);
    }, 'Reply saved.');

  const handleEdit = (id: string, comment: string) =>
    run(() => updateComment(id, comment), 'Comment updated.');

  const handleStatus = async (id: string, status: FeedbackStatus) => {
    setBusy(true);
    setBanner(null);
    setActionError(null);
    try {
      await setThreadStatus(id, status, role);
      setBanner(`Marked ${STATUS_LABELS[status].toLowerCase()}.`);
    } catch (err) {
      setActionError(err instanceof Error && err.message ? err.message : 'Could not update that thread.');
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await deleteComment(deleteTarget.id);
      if (selectedId === deleteTarget.id) setSelectedId(null);
      setBanner('Comment deleted.');
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(err instanceof Error && err.message ? err.message : 'Could not delete that comment.');
    } finally {
      setDeleteBusy(false);
    }
  };

  const filtersActive =
    statusFilter !== 'All statuses' ||
    severityFilter !== 'All severities' ||
    targetFilter !== 'All targets' ||
    mineOnly;

  /** The form on screen owns the yellow button; a reply box beside it steps down. */
  const composerShown = canStart && (composerOpen || compact);
  const loadFailed = Boolean(error) && !haveData;
  const retry = () => setReloadKey((k) => k + 1);

  const shellClass = [styles.shell, compact ? styles.compact : null].filter(Boolean).join(' ');
  const kpis = useMemo(() => {
    const open = allRoots.filter((r) => r.status === 'open').length;
    const addressed = allRoots.filter((r) => r.status === 'addressed').length;
    const resolved = allRoots.filter((r) => r.status === 'resolved').length;
    return { total: allRoots.length, open, addressed, resolved };
  }, [allRoots]);
  const emptyDataset = haveData && allRoots.length === 0;

  const toggleStatus = (label: string) =>
    setStatusFilter((current) => (current === label ? 'All statuses' : label));

  const clearFilters = () => {
    setStatusFilter('All statuses');
    setSeverityFilter('All severities');
    setTargetFilter('All targets');
    setMineOnly(false);
  };

  const filterSelect = (
    label: string,
    options: string[],
    value: string,
    onChange: (next: string) => void,
    icon: LucideIcon,
  ) => (
    <div className="inq-toolbar__sort">
      <Select
        label={label}
        hideLabel
        icon={icon}
        placeholder={null}
        options={options}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );

  return (
    <div className={shellClass}>
      {approved ? <p className={styles.approved}>Approved</p> : null}

      {emptyDataset || loadFailed ? null : (
      <div className={compact ? undefined : 'adm-bar adm-bar--reviews'}>
        <div className={compact ? 'inq-toolbar adm-toolbar' : 'inq-toolbar adm-toolbar adm-onerow'} role="search">
          {compact
            ? filterSelect('Status', ['All statuses', 'Open', 'Addressed', 'Resolved'], statusFilter, setStatusFilter, CircleDot)
            : null}
          {filterSelect('Severity', SEVERITY_FILTERS, severityFilter, setSeverityFilter, TriangleAlert)}
          {fixedTarget ? null : filterSelect('Target', TARGET_FILTERS, targetFilter, setTargetFilter, Target)}
          {filterSelect('Sort', SORTS, sortBy, setSortBy, ArrowUpDown)}
          <div className={styles.toolbarEnd}>
            <Switch label="Mine" checked={mineOnly} onChange={setMineOnly} />
            {canStart && !compact ? (
              <Button
                variant={composerOpen || selected ? 'secondary' : 'primary'}
                aria-expanded={composerOpen}
                onClick={() => setComposerOpen((open) => !open)}
              >
                {composerOpen ? 'Hide form' : 'New review'}
              </Button>
            ) : null}
          </div>
          <p className="visually-hidden" aria-live="polite">
            {haveData ? `${roots.length} thread${roots.length === 1 ? '' : 's'}` : ''}
          </p>
        </div>
      </div>
      )}

      {composerShown ? (
        <div className={styles.composer}>
          <div className={styles.composerHead}>
            <h2 className={styles.heading}>{fixedTarget ? 'Add a review' : 'New review'}</h2>
          </div>
          {notesError && !fixedTarget ? (
            <p className="na-error" role="alert">
              {notesError}
            </p>
          ) : null}
          <CommentForm
            key={fixedId || 'new'}
            mode="root"
            draftKey={`root:${fixedId || 'new'}`}
            lockedTarget={
              fixedTarget
                ? {
                    targetType: fixedTarget.targetType,
                    targetId: fixedTarget.targetId,
                    label: fixedTarget.label || TARGET_LABELS[fixedTarget.targetType],
                  }
                : null
            }
            notes={lockedNotes}
            notesLoading={notesLoading}
            instrumentId={instrumentId}
            busy={busy}
            onSubmit={handleCreate}
          />
        </div>
      ) : null}

      {!canStart && compact ? (
        <p className={styles.empty}>
          Advisers start review threads. You can reply and mark a thread addressed.
        </p>
      ) : null}

      {loadFailed ? (
        <EmptyState
          title="Reviews did not load"
          reason={error ?? ''}
          action={<Button onClick={retry}>Try again</Button>}
        />
      ) : error ? (
        <div className="adm-actions" role="alert">
          <p className="na-error">{error}</p>
          <Button variant="secondary" size="sm" onClick={retry}>
            Try again
          </Button>
        </div>
      ) : null}
      {actionError ? (
        <p role="alert" className="na-error">
          {actionError}
        </p>
      ) : null}
      {banner ? (
        <p role="status" className={styles.note}>
          {banner}
        </p>
      ) : null}

      <DelayedLoading
        loading={!haveData && !error}
        label="Loading reviews"
        onRetry={retry}
        skeleton={compact ? <SkelLine size="md" /> : <TableSkeleton rows={4} />}
      >
      {!haveData ? null : (
      <>
      {!compact && !emptyDataset ? (
        <CountLedger
          ariaLabel="Reviews by status"
          label="Threads"
          total={kpis.total}
          totalNote="review comments"
          rows={[
            {
              label: 'Open',
              value: kpis.open,
              note: 'awaiting response',
              active: statusFilter === 'Open',
              onSelect: () => toggleStatus('Open'),
            },
            {
              label: 'Addressed',
              value: kpis.addressed,
              note: 'proponent replied',
              active: statusFilter === 'Addressed',
              onSelect: () => toggleStatus('Addressed'),
            },
            {
              label: 'Resolved',
              value: kpis.resolved,
              note: 'closed by adviser',
              active: statusFilter === 'Resolved',
              onSelect: () => toggleStatus('Resolved'),
            },
          ]}
        />
      ) : null}
      {emptyDataset ? (
        <EmptyState
          title={fixedTarget ? 'No comments on this note yet' : 'No review threads yet'}
          reason={
            fixedTarget
              ? 'Adviser feedback appears here once a review is started.'
              : 'Advisers start threads on a note, question or instrument version.'
          }
          action={
            fixedTarget ? undefined : canStart ? (
              <Button
                variant={composerOpen ? 'secondary' : 'primary'}
                aria-expanded={composerOpen}
                onClick={() => setComposerOpen((open) => !open)}
              >
                {composerOpen ? 'Hide form' : 'Start a review'}
              </Button>
            ) : (
              <Button href="/admin/notes/">Open Findings log</Button>
            )
          }
        />
      ) : roots.length === 0 && !selected ? (
        <EmptyState
          title="No threads match"
          reason="Nothing fits the current filters."
          action={
            filtersActive ? (
              <Button variant="secondary" onClick={clearFilters}>
                Reset filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className={styles.layout}>
          <div className={styles.index}>
            {roots.length === 0 ? (
              <EmptyState
                title="No threads match"
                reason="The open thread is outside the current filters."
                action={
                  <Button variant="secondary" onClick={clearFilters}>
                    Reset filters
                  </Button>
                }
              />
            ) : (
            <ThreadList
              roots={roots}
              selectedId={selectedId}
              targetLabel={targetLabelFor}
              replyCounts={replyCounts}
              showTarget={!fixedTarget}
              onSelect={(id) => {
                pickedByTap.current = true;
                setBanner(null);
                setActionError(null);
                setSelectedId(id);
              }}
            />
            )}
          </div>
          <div className={styles.panel} ref={panelRef}>
            {selected ? (
              <ThreadPanel
                key={selected.id}
                root={selected}
                replies={replies}
                role={role}
                currentUid={user?.uid || ''}
                isSuperadmin={isSuperadmin}
                busy={busy || deleteBusy}
                quietReply={composerShown}
                targetLabel={targetLabelFor(selected)}
                noteHref={
                  !fixedTarget && selected.targetType === 'note'
                    ? `/admin/notes/?note=${encodeURIComponent(selected.targetId)}`
                    : null
                }
                onReply={handleReply}
                onEdit={handleEdit}
                onStatus={handleStatus}
                onRequestDelete={(row) => {
                  setDeleteError(null);
                  setDeleteTarget(row);
                }}
              />
            ) : (
              <p className={styles.panelHint}>Choose a thread to read it and reply.</p>
            )}
          </div>
        </div>
      )}
      </>
      )}
      </DelayedLoading>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete this comment?"
        body={
          deleteTarget?.parentId
            ? 'Permanently removes this reply from Firestore. This cannot be undone.'
            : 'Permanently removes this review comment. A thread that still has replies cannot be deleted — remove those replies first.'
        }
        busy={deleteBusy}
        error={deleteError}
        onCancel={() => {
          if (deleteBusy) return;
          setDeleteTarget(null);
          setDeleteError(null);
        }}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
