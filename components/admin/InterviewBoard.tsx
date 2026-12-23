'use client';

import { formatClock } from '@/survey/interviewSchedule';
import { useEffect, useMemo, useState } from 'react';
import { InterviewNotesDrawer } from '@/components/admin/InterviewNotesDrawer';
import { Button, Checkbox, IconButton } from '@/components/admin/ui';
import { Trash2 } from 'lucide-react';
import type { InterviewInviteRow } from '@/lib/firebase/interviewManage';
import type { InterviewContactStatus } from '@/survey/schema';

type BoardColumnId = Exclude<InterviewContactStatus, 'withdrawn'>;

const COLUMNS: { id: BoardColumnId; title: string }[] = [
  { id: 'not_contacted', title: 'Not contacted' },
  { id: 'pending_confirmation', title: 'Pending' },
  { id: 'confirmed', title: 'Confirmed' },
];

function formatSubmitted(iso: string): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

/** Short enough to stay on one line in a column; the year shows only when it is not this year. */
function formatDay(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  });
}

function timeLabel(row: InterviewInviteRow): string {
  if (row.preferredClock) return formatClock(row.preferredClock);
  if (row.preferredTime === 'Other' && row.preferredTimeOther) {
    return row.preferredTimeOther;
  }
  return row.preferredTime;
}

/** One phrase per invite: format, when, time. */
function whenLabel(row: InterviewInviteRow): string {
  const day = row.preferredDate
    ? formatDay(row.preferredDate)
    : row.preferredDays.length > 0
      ? row.preferredDays.map((d) => d.slice(0, 3)).join(', ')
      : '';
  return [row.interviewFormat, day, timeLabel(row)].filter(Boolean).join(' · ');
}

/** Legacy `withdrawn` invites stay visible under Not contacted so they can be deleted. */
function boardColumnFor(status: InterviewContactStatus): BoardColumnId {
  if (status === 'pending_confirmation' || status === 'confirmed') return status;
  return 'not_contacted';
}

function InviteRow({
  row,
  columnId,
  busyIds,
  onMarkContacted,
  onConfirm,
  onRequestDelete,
  onOpenNotes,
  canDelete,
  canEdit,
  selection,
  enter,
}: {
  enter: boolean;
  selection?: InviteSelection;
  row: InterviewInviteRow;
  canDelete: boolean;
  canEdit: boolean;
  columnId: BoardColumnId;
  busyIds: ReadonlySet<string>;
  onMarkContacted: (id: string, email: string) => void;
  onConfirm: (id: string, email: string) => void;
  onRequestDelete: (row: InterviewInviteRow) => void;
  onOpenNotes: (row: InterviewInviteRow) => void;
}) {
  const noteCount = row.notes?.length ?? 0;
  const selecting = Boolean(selection?.active);
  const isSelected = Boolean(selection?.selected.has(row.id));
  const busy = busyIds.has(row.id);
  return (
    <li
      className={`iv-row${isSelected ? ' is-selected' : ''}${enter ? ' is-entering' : ''}${busy ? ' is-busy' : ''}`}
      aria-busy={busy || undefined}
    >
      {selecting ? (
        <div className="iv-select">
          <Checkbox
            ariaLabel={`Select ${row.email}`}
            checked={isSelected}
            onChange={() => selection?.onToggle(row.id)}
          />
        </div>
      ) : null}
      <div className="iv-row__body">
        <div className="iv-row__main">
          <div className="iv-row__head">
            <p className="iv-row__email" title={row.email}>
              {row.email}
            </p>
            {canDelete ? (
              <IconButton
                className="iv-row__delete"
                variant="danger"
                label={`Delete invite for ${row.email}`}
                icon={<Trash2 size={18} />}
                disabled={busy}
                onClick={() => onRequestDelete(row)}
              />
            ) : null}
          </div>
          <p className="iv-row__when">{whenLabel(row)}</p>
          {row.preferredName ? <p className="iv-row__meta">Name: {row.preferredName}</p> : null}
          {row.addressAs ? <p className="iv-row__meta">Address as: {row.addressAs}</p> : null}
          <p className="iv-row__meta">
            {columnId === 'confirmed' && row.confirmedDateTime
              ? `Confirmed ${formatSubmitted(row.confirmedDateTime)}`
              : `Submitted ${formatSubmitted(row.submittedAt)}`}
          </p>
          {row.pending ? <p className="iv-row__meta">Waiting to sync</p> : null}
        </div>
        <div className="iv-row__actions">
          {canEdit && columnId !== 'confirmed' ? (
            <Button
              size="sm"
              variant="secondary"
              loading={busy}
              onClick={() =>
                (columnId === 'not_contacted' ? onMarkContacted : onConfirm)(row.id, row.email)
              }
            >
              {columnId === 'not_contacted' ? 'Mark contacted' : 'Mark confirmed'}
            </Button>
          ) : null}
          <Button size="sm" variant="quiet" onClick={() => onOpenNotes(row)}>
            View notes{noteCount > 0 ? ` (${noteCount})` : ''}
          </Button>
        </div>
      </div>
    </li>
  );
}

export interface InviteSelection {
  active: boolean;
  selected: ReadonlySet<string>;
  onToggle: (id: string) => void;
}

/**
 * Interview pipeline: three ruled lists, one invite per line. Columns on desktop,
 * stacked on narrow screens. No tabs, no cards.
 */
export function InterviewBoard({
  rows,
  busyIds,
  error,
  status,
  onMarkContacted,
  onConfirm,
  onRequestDelete,
  onAddNote,
  canDelete,
  canEdit,
  selection,
}: {
  selection?: InviteSelection;
  canDelete: boolean;
  canEdit: boolean;
  rows: InterviewInviteRow[];
  busyIds: ReadonlySet<string>;
  error: string | null;
  status: string | null;
  onMarkContacted: (id: string, email: string) => void;
  onConfirm: (id: string, email: string) => void;
  onRequestDelete: (row: InterviewInviteRow) => void;
  onAddNote: (id: string, text: string) => Promise<boolean>;
}) {
  const [notesId, setNotesId] = useState<string | null>(null);
  /** Read from the live rows, so a deleted invite closes its drawer. */
  const notesRow = rows.find((r) => r.id === notesId) ?? null;
  /** Rows that exist at first paint stay still; only rows that arrive or move afterwards ease in. */
  const [settled, setSettled] = useState(false);
  useEffect(() => setSettled(true), []);

  const byColumn = useMemo(() => {
    const map: Record<BoardColumnId, InterviewInviteRow[]> = {
      not_contacted: [],
      pending_confirmation: [],
      confirmed: [],
    };
    for (const row of rows) {
      map[boardColumnFor(row.contactStatus)].push(row);
    }
    return map;
  }, [rows]);

  const rowProps = {
    busyIds,
    onMarkContacted,
    onConfirm,
    onRequestDelete,
    onOpenNotes: (row: InterviewInviteRow) => setNotesId(row.id),
    canDelete,
    canEdit,
    selection,
    enter: settled,
  };

  return (
    <div className="interview-board" role="region" aria-label="Interview invites pipeline">
      <div className="iv-stages">
        {COLUMNS.map((col) => {
          const list = byColumn[col.id];
          return (
            <section key={col.id} className="iv-stage" aria-labelledby={`interview-col-${col.id}`}>
              <h2 id={`interview-col-${col.id}`} className="iv-stage__title">
                {col.title}
              </h2>
              {list.length === 0 ? (
                <p className="iv-stage__empty">None</p>
              ) : (
                <ul className="iv-list">
                  {list.map((row) => (
                    <InviteRow key={row.id} row={row} columnId={col.id} {...rowProps} />
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <InterviewNotesDrawer
        row={notesRow}
        busy={Boolean(notesRow && busyIds.has(notesRow.id))}
        error={error}
        status={status}
        canEdit={canEdit}
        onClose={() => setNotesId(null)}
        onAddNote={(text) => (notesRow ? onAddNote(notesRow.id, text) : Promise.resolve(false))}
      />
    </div>
  );
}
