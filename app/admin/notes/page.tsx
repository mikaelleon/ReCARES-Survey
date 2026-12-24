'use client';

import { PageHeading } from '@/components/admin/PageHeading';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CountLedger } from '@/components/admin/CountLedger';
import { ConfirmDeleteModal } from '@/components/admin/ConfirmDeleteModal';
import { AdminOverlayPortal } from '@/components/admin/AdminOverlayPortal';
import { useDrawerFocus } from '@/components/admin/useDrawerFocus';
import { FindingNoteDetail } from '@/components/admin/notes/FindingNoteDetail';
import { FindingNoteForm } from '@/components/admin/notes/FindingNoteForm';
import { FindingNotesList } from '@/components/admin/notes/FindingNotesList';
import { NotebookPen, SearchX, WifiOff, X } from 'lucide-react';
import { subscribeFeedback } from '@/lib/firebase/adviserFeedback';
import {
  FINDING_SORT_OPTIONS,
  FindingNotesToolbar,
  type FindingSortOption,
} from '@/components/admin/notes/FindingNotesToolbar';
import { Button, DelayedLoading, EmptyState, IconButton } from '@/components/admin/ui';
import { CardGridSkeleton } from '@/components/admin/notes/CardGridSkeleton';
import { canWriteFindingNotes } from '@/lib/admin/access';
import { RESPONSE_QUESTION_OPTIONS } from '@/lib/admin/questionIndex';
import { useAuth } from '@/lib/auth/AuthProvider';
import {
  createNote,
  deleteNote,
  FINDING_STATUS_LABELS,
  questionTitle,
  subscribeNotes,
  updateNote,
  type FindingNoteInput,
  type FindingNoteRow,
} from '@/lib/firebase/findingNotes';
import { useQueryParam } from '@/lib/navigation/useQueryParam';

/** Side drawer shell: focus moves in and stays in, Escape closes, the page behind stops scrolling. */
function DrawerPanel({
  onClose,
  labelledBy,
  children,
}: {
  onClose: () => void;
  labelledBy?: string;
  children: ReactNode;
}) {
  const [panel, setPanel] = useState<HTMLElement | null>(null);
  useDrawerFocus(true, panel, onClose);
  return (
    <aside
      ref={setPanel}
      className="admin-drawer finding-note-drawer"
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
    >
      {children}
    </aside>
  );
}

function FindingNotesContent() {
  const { user, can, isSuperadmin } = useAuth();
  const canView = can('findingNotes');
  const canWrite = canWriteFindingNotes(
    user
      ? {
          fullName: user.name || '',
          email: user.email,
          requestedRole: user.requestedRole || '',
          role: user.role,
          status: user.status === 'active' ? 'active' : 'pending',
          permissions: user.permissions,
        }
      : null,
  );

  const questionParam = useQueryParam('questionId');
  const newParam = useQueryParam('new');
  const noteParam = useQueryParam('note');
  const openedNote = useRef<string | null>(null);

  const [rows, setRows] = useState<FindingNoteRow[]>([]);
  const [approvedIds, setApprovedIds] = useState<ReadonlySet<string>>(new Set());
  const [haveData, setHaveData] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [tagFilter, setTagFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [questionFilter, setQuestionFilter] = useState('all');
  const [sortBy, setSortBy] = useState<FindingSortOption>(FINDING_SORT_OPTIONS[0]);
  const [mineOnly, setMineOnly] = useState(false);

  const [selected, setSelected] = useState<FindingNoteRow | null>(null);
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null);
  const [editTarget, setEditTarget] = useState<FindingNoteRow | null>(null);
  const [presetQuestionId, setPresetQuestionId] = useState<string | null>(null);
  const [formBusy, setFormBusy] = useState(false);
  const formDirty = useRef(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const setFormDirty = useCallback((dirty: boolean) => {
    formDirty.current = dirty;
  }, []);

  const [deleteTarget, setDeleteTarget] = useState<FindingNoteRow | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const uid = user?.uid;
  useEffect(() => {
    if (!canView || !uid) return;
    setError(null);
    return subscribeNotes(
      (next) => {
        setRows(next);
        setHaveData(true);
        setError(null);
      },
      (message) => setError(message),
    );
  }, [canView, uid, reloadKey]);

  useEffect(() => {
    if (!canView || !uid) return;
    return subscribeFeedback(
      (feedback) => {
        const ids = new Set<string>();
        for (const row of feedback) {
          if (!row.parentId && row.targetType === 'note' && row.severity === 'approved') {
            ids.add(row.targetId);
          }
        }
        setApprovedIds(ids);
      },
      () => {
        /* The note detail reports review load errors. */
      },
    );
  }, [canView, uid, reloadKey]);

  useEffect(() => {
    if (!canView || !canWrite || !can('findingNotesCreate')) return;
    if (newParam === '1' || (questionParam && questionParam.length > 0)) {
      setPresetQuestionId(questionParam || null);
      setFormMode('create');
      setEditTarget(null);
      setSelected(null);
    }
  }, [canView, canWrite, can, newParam, questionParam]);

  useEffect(() => {
    if (!noteParam || newParam === '1' || openedNote.current === noteParam) return;
    const hit = rows.find((row) => row.id === noteParam);
    if (!hit) return;
    openedNote.current = noteParam;
    setSelected(hit);
  }, [noteParam, newParam, rows]);

  const selectedId = selected?.id;
  useEffect(() => {
    if (!selectedId) return;
    const fresh = rows.find((r) => r.id === selectedId);
    if (fresh) setSelected(fresh);
    else setSelected(null);
  }, [rows, selectedId]);

  const canCreate = canWrite && can('findingNotesCreate');
  // Authors and superadmins, matching the Firestore rules.
  const owns = (row: FindingNoteRow) => row.authorUid === user?.uid || isSuperadmin;
  const mayEdit = (row: FindingNoteRow) => canWrite && can('findingNotesEdit') && owns(row);
  const mayDelete = (row: FindingNoteRow) => canWrite && can('findingNotesDelete') && owns(row);

  const questionOptions = useMemo(() => {
    const ids = new Set(RESPONSE_QUESTION_OPTIONS.map((q) => q.id));
    for (const row of rows) ids.add(row.questionId);
    return [
      { value: 'all', label: 'All questions' },
      ...Array.from(ids, (id) => ({ value: id, label: questionTitle(id) })),
    ];
  }, [rows]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = rows.filter((row) => {
      if (mineOnly && user && row.authorUid !== user.uid) return false;
      if (tagFilter !== 'all' && row.tag !== tagFilter) return false;
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (questionFilter !== 'all' && row.questionId !== questionFilter) return false;
      if (q) {
        const hay = `${row.title} ${row.body}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list = [...list];
    list.sort((a, b) => {
      if (sortBy === 'Title (A–Z)') {
        return a.title.toLowerCase().localeCompare(b.title.toLowerCase());
      }
      if (sortBy === 'Status') {
        return a.status.localeCompare(b.status) || b.updatedMs - a.updatedMs;
      }
      if (sortBy === 'Created (newest)') return b.createdMs - a.createdMs;
      if (sortBy === 'Created (oldest)') return a.createdMs - b.createdMs;
      if (sortBy === 'Updated (oldest)') return a.updatedMs - b.updatedMs;
      return b.updatedMs - a.updatedMs;
    });
    return list;
  }, [rows, search, tagFilter, statusFilter, questionFilter, sortBy, mineOnly, user]);

  const kpis = useMemo(() => {
    const draft = rows.filter((r) => r.status === 'draft').length;
    const reviewed = rows.filter((r) => r.status === 'reviewed').length;
    const final = rows.filter((r) => r.status === 'final').length;
    return { total: rows.length, draft, reviewed, final };
  }, [rows]);

  const resetFilters = useCallback(() => {
    setSearch('');
    setTagFilter('all');
    setStatusFilter('all');
    setQuestionFilter('all');
    setMineOnly(false);
    setSortBy(FINDING_SORT_OPTIONS[0]);
  }, []);

  const closeForm = useCallback(
    (force = false) => {
      if (formBusy && !force) return;
      if (formDirty.current && !force) {
        setConfirmDiscard(true);
        return;
      }
      formDirty.current = false;
      setConfirmDiscard(false);
      setFormMode(null);
      setEditTarget(null);
      setPresetQuestionId(null);
    },
    [formBusy],
  );

  const handleCreate = async (input: FindingNoteInput) => {
    if (!user) return;
    setFormBusy(true);
    setNote(null);
    try {
      await createNote(input, { uid: user.uid, name: user.name || user.email });
      setNote('Finding note created.');
      setFormBusy(false);
      closeForm(true);
    } catch (err) {
      setFormBusy(false);
      throw err;
    }
  };

  const handleUpdate = async (input: FindingNoteInput) => {
    if (!user || !editTarget) return;
    setFormBusy(true);
    setNote(null);
    try {
      await updateNote(editTarget.id, input, editTarget, user.uid, isSuperadmin);
      setNote('Finding note updated.');
      setFormBusy(false);
      closeForm(true);
    } catch (err) {
      setFormBusy(false);
      throw err;
    }
  };

  const confirmDelete = async () => {
    if (!user || !deleteTarget) return;
    setDeleteBusy(true);
    setDeleteError(null);
    setNote(null);
    try {
      await deleteNote(deleteTarget.id, deleteTarget, user.uid, isSuperadmin);
      setNote(`Deleted “${deleteTarget.title}”.`);
      if (selected?.id === deleteTarget.id) setSelected(null);
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(
        err instanceof Error && err.message ? err.message : 'Could not delete that note.',
      );
    } finally {
      setDeleteBusy(false);
    }
  };

  if (!user) return null;

  if (!canView) {
    return (
      <section className="dash-page finding-notes-page" aria-labelledby="finding-notes-title">
        <div className="dash-page__header">
          <PageHeading id="finding-notes-title" title="Findings log" sub={"Analysis notes linked to Responses questions. Advisers can read; only authors (and superadmins) can edit."} />
        </div>
        <EmptyState
          title="Findings log not enabled"
          reason="Ask a superadmin to turn on the Findings log permission for your account."
        />
      </section>
    );
  }

  const hasFilters =
    Boolean(search.trim()) ||
    tagFilter !== 'all' ||
    statusFilter !== 'all' ||
    questionFilter !== 'all' ||
    mineOnly;

  const emptyDataset = haveData && rows.length === 0;
  const startCreate = () => {
    setPresetQuestionId(null);
    setEditTarget(null);
    setFormMode('create');
    setSelected(null);
  };
  const startEdit = (row: FindingNoteRow) => {
    setEditTarget(row);
    setFormMode('edit');
    setSelected(null);
  };
  const askDelete = (row: FindingNoteRow) => {
    setDeleteError(null);
    setDeleteTarget(row);
  };
  const summary = [
    { label: 'Draft', value: kpis.draft, note: 'still being written' },
    { label: 'Reviewed', value: kpis.reviewed, note: 'ready for feedback' },
    { label: 'Final', value: kpis.final, note: 'locked until unlocked' },
  ];

  return (
    <section className="dash-page finding-notes-page" aria-labelledby="finding-notes-title">
      <div className="dash-page__header">
        <PageHeading id="finding-notes-title" title="Findings log" sub={"Analysis notes linked to Responses questions. Advisers can read; only authors (and superadmins) can edit."} />
        <div className="dash-page__tools adm-actions adm-actions--end">
          {canCreate && !emptyDataset ? (
            <Button size="sm" onClick={startCreate}>
              New note
            </Button>
          ) : !canWrite ? (
            <p className="finding-notes-page__readonly" role="status">
              Read-only · Adviser
            </p>
          ) : null}
        </div>
      </div>

      {emptyDataset || (error && !haveData) ? null : (
      <FindingNotesToolbar
        search={search}
        onSearchChange={setSearch}
        tagFilter={tagFilter}
        onTagFilterChange={setTagFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        questionOptions={questionOptions}
        questionFilter={questionFilter}
        onQuestionFilterChange={setQuestionFilter}
        sortBy={sortBy}
        onSortByChange={setSortBy}
        mineOnly={mineOnly}
        onMineOnlyChange={setMineOnly}
        resultCount={haveData ? shown.length : undefined}
      />
      )}

      {error && !haveData ? (
        <EmptyState
          icon={<WifiOff size={24} />}
          title="Could not load finding notes"
          reason={error}
          action={<Button onClick={() => setReloadKey((k) => k + 1)}>Try again</Button>}
        />
      ) : error ? (
        <p className="na-error" role="alert">
          {error}{' '}
          <Button variant="secondary" size="sm" onClick={() => setReloadKey((k) => k + 1)}>
            Try again
          </Button>
        </p>
      ) : null}
      {note ? (
        <p role="status" className="admin-kanban-note">
          {note}
        </p>
      ) : null}

      <DelayedLoading
        loading={!haveData && !error}
        label="Loading finding notes"
        onRetry={() => setReloadKey((k) => k + 1)}
        skeleton={
          <>
            <CountLedger ariaLabel="Findings summary" label="Notes" total={0} totalNote="" rows={[]} loading />
            <CardGridSkeleton />
          </>
        }
      >
        {haveData ? (
          <>
            {emptyDataset ? (
              <EmptyState
                icon={<NotebookPen size={24} />}
                title="No finding notes yet"
                reason={
                  canCreate
                    ? 'Notes capture the barriers, themes, anomalies and recommendations you find.'
                    : 'Analysis notes from the proponents appear here.'
                }
                action={
                  canCreate ? (
                    <Button onClick={startCreate}>Write the first note</Button>
                  ) : (
                    <Button variant="secondary" href="/admin/responses/">
                      View responses
                    </Button>
                  )
                }
              />
            ) : (
              <CountLedger
                ariaLabel="Findings summary"
                label="Notes"
                total={kpis.total}
                totalNote="Across the team log"
                rows={summary}
              />
            )}
            {emptyDataset ? null : shown.length === 0 ? (
              <EmptyState
                icon={<SearchX size={24} />}
                title="No notes match"
                reason={
                  search.trim()
                    ? `Nothing matches “${search.trim()}” with these filters.`
                    : 'Nothing matches these filters.'
                }
                action={
                  hasFilters ? (
                    <Button variant="secondary" onClick={resetFilters}>
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <FindingNotesList
                rows={shown}
                mayEdit={mayEdit}
                mayDelete={mayDelete}
                approvedIds={approvedIds}
                onOpen={(row) => {
                  setSelected(row);
                  setFormMode(null);
                }}
                onEdit={startEdit}
                onDelete={askDelete}
              />
            )}
          </>
        ) : null}
      </DelayedLoading>

      {selected ? (
        <AdminOverlayPortal>
          <div className="admin-drawer-root" role="presentation">
            <button
              type="button"
              className="admin-drawer__backdrop"
              aria-label="Close detail"
              onClick={() => setSelected(null)}
            />
            <DrawerPanel onClose={() => setSelected(null)} labelledBy="finding-detail-title">
              <FindingNoteDetail
                note={selected}
                canEdit={mayEdit(selected)}
                canDelete={mayDelete(selected)}
                onEdit={() => startEdit(selected)}
                onDelete={() => askDelete(selected)}
                onClose={() => setSelected(null)}
              />
            </DrawerPanel>
          </div>
        </AdminOverlayPortal>
      ) : null}

      {formMode ? (
        <AdminOverlayPortal>
          <div className="admin-drawer-root" role="presentation">
            <button
              type="button"
              className="admin-drawer__backdrop"
              aria-label="Close form"
              onClick={() => closeForm()}
            />
            <DrawerPanel onClose={() => closeForm()} labelledBy="finding-form-title">
              <header className="admin-drawer__head">
                <h2 id="finding-form-title" className="admin-drawer__title">
                  {formMode === 'create' ? 'New finding note' : 'Edit finding note'}
                </h2>
                <IconButton onDark label="Close" icon={<X size={18} />} onClick={() => closeForm()} />
              </header>
              <div className="admin-drawer__body">
                <FindingNoteForm
                  key={editTarget?.id ?? `new:${presetQuestionId ?? ''}`}
                  onDirtyChange={setFormDirty}
                  mode={formMode}
                  initial={formMode === 'edit' ? editTarget : null}
                  presetQuestionId={formMode === 'create' ? presetQuestionId : null}
                  lockedFinal={formMode === 'edit' && editTarget?.status === 'final'}
                  busy={formBusy}
                  onSubmit={formMode === 'create' ? handleCreate : handleUpdate}
                  onCancel={() => closeForm()}
                />
              </div>
            </DrawerPanel>
          </div>
        </AdminOverlayPortal>
      ) : null}

      <ConfirmDeleteModal
        open={confirmDiscard}
        title="Discard unsaved changes?"
        body="What you typed in this note has not been saved."
        confirmLabel="Discard changes"
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={() => closeForm(true)}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title={`Delete “${deleteTarget?.title || 'this note'}”?`}
        body="Permanently removes this finding note from Firestore. This cannot be undone."
        confirmLabel="Delete note"
        busy={deleteBusy}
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

export default function AdminFindingNotesPage() {
  return (
    <FindingNotesContent />
  );
}
