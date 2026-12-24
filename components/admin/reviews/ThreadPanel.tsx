'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { QuestionWording } from '@/components/admin/notes/QuestionWording';
import { CommentForm } from '@/components/admin/reviews/CommentForm';
import { useDraft } from '@/components/admin/reviews/useDraft';
import styles from '@/components/admin/reviews/styles';
import { Button, Textarea } from '@/components/admin/ui';
import { canResolveThread, type AdminRole } from '@/lib/admin/access';
import {
  SEVERITY_LABELS,
  STATUS_LABELS,
  commentInputHasErrors,
  validateCommentInput,
  type FeedbackComment,
  type FeedbackStatus,
} from '@/lib/firebase/adviserFeedback';

function formatWhen(ms: number): string {
  if (!ms) return '—';
  try {
    return new Date(ms).toLocaleString(undefined, {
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

function CommentBlock({
  row,
  currentUid,
  isSuperadmin,
  busy,
  canDelete,
  root = false,
  deleteHint,
  onEdit,
  onRequestDelete,
  onEditingChange,
}: {
  row: FeedbackComment;
  currentUid: string;
  isSuperadmin: boolean;
  busy: boolean;
  canDelete: boolean;
  root?: boolean;
  deleteHint?: string | null;
  onEdit: (id: string, comment: string) => Promise<void>;
  onRequestDelete: (row: FeedbackComment) => void;
  onEditingChange: (delta: 1 | -1) => void;
}) {
  // An unsaved edit survives switching threads; having one means the editor is still open.
  const [draft, setDraft, clearDraft] = useDraft(`edit:${row.id}`, row.comment);
  const [editing, setEditing] = useState(draft !== row.comment);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mine = row.authorUid === currentUid;
  const mayDelete = mine || isSuperadmin;

  useEffect(() => {
    if (!mine || !editing) return;
    onEditingChange(1);
    return () => onEditingChange(-1);
  }, [mine, editing, onEditingChange]);

  const save = async () => {
    const fieldErrors = validateCommentInput({ comment: draft }, { mode: 'reply' });
    if (commentInputHasErrors(fieldErrors)) {
      setError(fieldErrors.comment || 'Fix the highlighted fields.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onEdit(row.id, draft.trim());
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Could not update that comment.');
    } finally {
      setSaving(false);
    }
  };

  const cancel = () => {
    clearDraft();
    setError(null);
    setEditing(false);
  };

  return (
    <article className={`${styles.comment} ${root ? styles.commentRoot : styles.commentReply}`}>
      {editing ? (
        <Textarea
          label="Comment"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          error={error}
          helperText={`${draft.trim().length}/1000`}
          disabled={busy}
        />
      ) : (
        <p className={styles.commentBody}>{row.comment}</p>
      )}
      <p className={styles.meta}>
        {root && row.severity ? (
          <>
            {row.severity === 'required_fix' ? (
              <strong>{SEVERITY_LABELS[row.severity]}</strong>
            ) : (
              SEVERITY_LABELS[row.severity]
            )}
            {' · '}
          </>
        ) : null}
        {root && row.status ? `${STATUS_LABELS[row.status]} · ` : null}
        {row.authorName}
        {' · '}
        {formatWhen(row.updatedAtMs)}
        {row.edited ? ' · Edited' : null}
        {row.pending ? ' · Not synced yet' : null}
      </p>
      <div className={`${styles.actions} adm-actions`}>
        {mayDelete ? (
          <Button
            variant="quiet"
            size="sm"
            className="rv-delete"
            disabled={busy || !canDelete}
            onClick={() => onRequestDelete(row)}
          >
            Delete
          </Button>
        ) : null}
        {mine && !editing ? (
          <Button
            variant="secondary"
            size="sm"
            disabled={busy}
            onClick={() => {
              setDraft(row.comment);
              setError(null);
              setEditing(true);
            }}
          >
            Edit
          </Button>
        ) : null}
        {mine && editing ? (
          <>
            <Button variant="secondary" size="sm" disabled={saving} onClick={cancel}>
              Cancel
            </Button>
            <Button size="sm" loading={saving} disabled={busy} onClick={() => void save()}>
              Save changes
            </Button>
          </>
        ) : null}
      </div>
      {mayDelete && !canDelete && deleteHint ? (
        <p className={styles.meta}>{deleteHint}</p>
      ) : null}
    </article>
  );
}

/**
 * One review thread: root comment, chronological replies, and status actions.
 */
export function ThreadPanel({
  root,
  replies,
  role,
  currentUid,
  isSuperadmin,
  busy,
  targetLabel,
  noteHref,
  onReply,
  onEdit,
  onStatus,
  onRequestDelete,
  quietReply = false,
}: {
  root: FeedbackComment;
  replies: FeedbackComment[];
  role: AdminRole | null;
  currentUid: string;
  isSuperadmin: boolean;
  busy: boolean;
  targetLabel: string;
  noteHref?: string | null;
  onReply: (parentId: string, comment: string) => Promise<void>;
  onEdit: (id: string, comment: string) => Promise<void>;
  onStatus: (id: string, status: FeedbackStatus) => Promise<void>;
  onRequestDelete: (row: FeedbackComment) => void;
  /** Another form on screen already has the yellow button. */
  quietReply?: boolean;
}) {
  // While a comment is being edited, its Save is the yellow button, not Send reply.
  const [editingCount, setEditingCount] = useState(0);
  const onEditingChange = useCallback((delta: 1 | -1) => setEditingCount((n) => n + delta), []);
  const canResolve = canResolveThread(role);
  const staff = role === 'admin' || role === 'adviser' || role === 'superadmin';
  const resolved = root.status === 'resolved';
  const replyCount = Math.max(root.replyCount, replies.length);
  const rootDeleteBlocked = replyCount > 0;

  return (
    <div className={styles.thread}>
      <header className={styles.threadHead}>
        <h2 className={styles.heading}>{targetLabel}</h2>
        {root.targetType === 'question' ? <QuestionWording questionId={root.targetId} /> : null}
        {noteHref ? (
          <p className={styles.meta}>
            <Link className={styles.link} href={noteHref}>
              Open in Findings log
            </Link>
          </p>
        ) : null}
      </header>
      <CommentBlock
        row={root}
        root
        currentUid={currentUid}
        isSuperadmin={isSuperadmin}
        busy={busy}
        canDelete={!rootDeleteBlocked}
        deleteHint="Delete the replies before deleting this review. A thread with replies cannot be removed."
        onEdit={onEdit}
        onRequestDelete={onRequestDelete}
        onEditingChange={onEditingChange}
      />
      {/* At the far end, away from the Delete above. */}
      <div className={`${styles.actions} adm-actions adm-actions--end`}>
        {root.status === 'open' && staff ? (
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => void onStatus(root.id, 'addressed')}>
            Mark addressed
          </Button>
        ) : null}
        {root.status === 'addressed' && canResolve ? (
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => void onStatus(root.id, 'resolved')}>
            Resolve
          </Button>
        ) : null}
        {resolved && canResolve ? (
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => void onStatus(root.id, 'open')}>
            Reopen
          </Button>
        ) : null}
      </div>
      {replies.length > 0 ? (
        <ul className={styles.replies} aria-label="Replies">
          {replies.map((reply) => (
            <li key={reply.id}>
              <CommentBlock
                row={reply}
                currentUid={currentUid}
                isSuperadmin={isSuperadmin}
                busy={busy}
                canDelete
                onEdit={onEdit}
                onRequestDelete={onRequestDelete}
                onEditingChange={onEditingChange}
              />
            </li>
          ))}
        </ul>
      ) : null}
      {resolved ? (
        <p className={styles.empty}>
          This thread is resolved. An adviser can reopen it before anyone replies.
        </p>
      ) : staff ? (
        <CommentForm
          mode="reply"
          draftKey={`reply:${root.id}`}
          busy={busy}
          quietSubmit={quietReply || editingCount > 0}
          onSubmit={async (input) => {
            await onReply(root.id, input.comment);
          }}
        />
      ) : null}
    </div>
  );
}
