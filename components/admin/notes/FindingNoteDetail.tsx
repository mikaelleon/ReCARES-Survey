'use client';

import { X } from 'lucide-react';
import { QuestionWording } from '@/components/admin/notes/QuestionWording';
import { NoteFeedbackSection } from '@/components/admin/reviews/NoteFeedbackSection';
import { Button, IconButton } from '@/components/admin/ui';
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

/**
 * Read-only detail panel for one finding note, including its adviser review thread.
 */
export function FindingNoteDetail({
  note,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
  onClose,
}: {
  note: FindingNoteRow;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const locked = note.status === 'final';

  return (
    <article className="finding-note-detail" aria-labelledby="finding-detail-title">
      <header className="finding-note-detail__head">
        <div>
          <h2 id="finding-detail-title" className="finding-note-detail__title">
            {note.title}
          </h2>
          <p className="finding-note-detail__meta">
            {FINDING_TAG_LABELS[note.tag]} · {FINDING_STATUS_LABELS[note.status]} ·{' '}
            {note.authorName}
            {note.pending ? ' · Not synced yet' : ''}
          </p>
        </div>
        <IconButton onDark label="Close" icon={<X size={18} />} onClick={onClose} />
      </header>

      <dl className="finding-note-detail__dl">
        <div className="finding-note-detail__question">
          <dt>Question</dt>
          <dd>
            {questionTitle(note.questionId)}
            <QuestionWording questionId={note.questionId} />
          </dd>
        </div>
        <div>
          <dt>Updated</dt>
          <dd>{formatWhen(note.updatedAt)}</dd>
        </div>
        <div>
          <dt>Created</dt>
          <dd>{formatWhen(note.createdAt)}</dd>
        </div>
      </dl>

      <div className="finding-note-detail__body">
        <h3 className="finding-note-detail__sub">Finding</h3>
        <p className="finding-note-detail__text">{note.body}</p>
      </div>

      <div className="finding-note-detail__feedback">
        <h3 className="finding-note-detail__sub">Adviser feedback</h3>
        <NoteFeedbackSection noteId={note.id} noteTitle={note.title} />
      </div>

      {canEdit || canDelete ? (
        <div className="finding-note-detail__actions adm-actions">
          {canDelete ? (
            <Button
              variant="danger"
              className="finding-delete"
              onClick={onDelete}
              disabled={locked}
              title={locked ? 'Revert to draft before deleting' : undefined}
            >
              Delete
            </Button>
          ) : null}
          {canEdit ? (
            <Button variant="secondary" onClick={onEdit}>
              {locked ? 'Revert to draft' : 'Edit'}
            </Button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
