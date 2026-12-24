'use client';

import { Button } from '@/components/admin/ui';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  FINDING_STATUS_LABELS,
  FINDING_TAG_LABELS,
  questionTitle,
  type FindingNoteRow,
} from '@/lib/firebase/findingNotes';

function formatWhen(iso: string): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

function snippet(body: string, max = 140): string {
  const t = body.trim().replace(/\s+/g, ' ');
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

/**
 * Card grid of finding notes — Dashboard insight-card language.
 */
export function FindingNotesList({
  rows,
  mayEdit,
  mayDelete,
  approvedIds,
  onOpen,
  onEdit,
  onDelete,
}: {
  rows: FindingNoteRow[];
  mayEdit: (row: FindingNoteRow) => boolean;
  mayDelete: (row: FindingNoteRow) => boolean;
  /** Note ids that have an adviser comment with severity approved. */
  approvedIds?: ReadonlySet<string>;
  onOpen: (row: FindingNoteRow) => void;
  onEdit: (row: FindingNoteRow) => void;
  onDelete: (row: FindingNoteRow) => void;
}) {
  return (
    <ul className="finding-notes-grid">
      {rows.map((row) => {
        const locked = row.status === 'final';
        return (
          <li key={row.id}>
            <article className="finding-note-card" aria-labelledby={`finding-card-${row.id}`}>
              <header className="finding-note-card__head">
                <div className="finding-note-card__chips">
                  <span className={`finding-tag finding-tag--${row.tag}`}>
                    {FINDING_TAG_LABELS[row.tag]}
                  </span>
                  <span className={`finding-status finding-status--${row.status}`}>
                    {FINDING_STATUS_LABELS[row.status]}
                  </span>
                  {approvedIds?.has(row.id) ? (
                    <StatusBadge tone="emerald">Approved</StatusBadge>
                  ) : null}
                  {row.pending ? <span className="finding-status">Not synced yet</span> : null}
                </div>
                <h3 id={`finding-card-${row.id}`} className="finding-note-card__title">
                  <button type="button" onClick={() => onOpen(row)}>
                    {row.title}
                  </button>
                </h3>
              </header>

              <p className="finding-note-card__body">{snippet(row.body)}</p>

              <dl className="finding-note-card__meta">
                <div>
                  <dt>Question</dt>
                  <dd>{questionTitle(row.questionId)}</dd>
                </div>
                <div>
                  <dt>Author</dt>
                  <dd>{row.authorName}</dd>
                </div>
                <div>
                  <dt>Updated</dt>
                  <dd>{formatWhen(row.updatedAt)}</dd>
                </div>
              </dl>

              <footer className="finding-note-card__foot adm-actions">
                {mayDelete(row) ? (
                  <Button
                    variant="danger"
                    size="sm"
                    className="finding-delete"
                    disabled={locked}
                    title={locked ? 'Revert to draft before deleting' : undefined}
                    onClick={() => onDelete(row)}
                  >
                    Delete
                  </Button>
                ) : null}
                {mayEdit(row) ? (
                  <Button variant="secondary" size="sm" onClick={() => onEdit(row)}>
                    {locked ? 'Unlock' : 'Edit'}
                  </Button>
                ) : null}
                <Button variant="secondary" size="sm" onClick={() => onOpen(row)}>
                  View note
                </Button>
              </footer>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
