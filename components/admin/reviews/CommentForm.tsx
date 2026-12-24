'use client';

import { FormEvent, useEffect, useState } from 'react';
import { QuestionWording } from '@/components/admin/notes/QuestionWording';
import { useDraft } from '@/components/admin/reviews/useDraft';
import { Button, Select, Textarea } from '@/components/admin/ui';
import { RESPONSE_QUESTION_OPTIONS, isKnownQuestionId } from '@/lib/admin/questionIndex';
import {
  FEEDBACK_SEVERITIES,
  FEEDBACK_TARGET_TYPES,
  SEVERITY_LABELS,
  TARGET_LABELS,
  commentInputHasErrors,
  validateCommentInput,
  type CommentFieldErrors,
  type FeedbackSeverity,
  type FeedbackTargetType,
  type RootCommentInput,
} from '@/lib/firebase/adviserFeedback';
import styles from '@/components/admin/reviews/styles';

const TARGET_OPTIONS = FEEDBACK_TARGET_TYPES.map((t) => ({ value: t, label: TARGET_LABELS[t] }));
const SEVERITY_OPTIONS = FEEDBACK_SEVERITIES.map((s) => ({ value: s, label: SEVERITY_LABELS[s] }));
const QUESTION_OPTIONS = RESPONSE_QUESTION_OPTIONS.map((q) => ({ value: q.id, label: q.title }));

export interface ReviewNoteOption {
  id: string;
  title: string;
}

/**
 * Root comment form (adviser) or a one-level reply box.
 */
export function CommentForm({
  mode,
  draftKey,
  lockedTarget,
  notes,
  notesLoading = false,
  instrumentId,
  busy = false,
  submitLabel,
  quietSubmit = false,
  onSubmit,
}: {
  mode: 'root' | 'reply';
  /** Where the unsaved text is remembered. One per thread or target. */
  draftKey: string;
  lockedTarget?: { targetType: FeedbackTargetType; targetId: string; label: string } | null;
  notes?: ReviewNoteOption[];
  notesLoading?: boolean;
  instrumentId?: string;
  busy?: boolean;
  submitLabel?: string;
  quietSubmit?: boolean;
  onSubmit: (input: RootCommentInput) => Promise<void>;
}) {
  const [targetType, setTargetType] = useDraft(`${draftKey}:type`, 'note', false) as unknown as [
    FeedbackTargetType,
    (value: FeedbackTargetType) => void,
  ];
  const [targetId, setTargetId] = useDraft(`${draftKey}:target`, '', false);
  const [severity, setSeverity] = useDraft(`${draftKey}:severity`, 'suggestion', false);
  const [comment, setComment, clearComment] = useDraft(draftKey);
  const [errors, setErrors] = useState<CommentFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (lockedTarget) return;
    if (targetType === 'note') {
      const list = notes ?? [];
      // Keep a remembered pick while the notes are still arriving.
      if (list.length && !list.some((note) => note.id === targetId)) setTargetId(list[0]!.id);
    } else if (targetType === 'question') {
      if (!isKnownQuestionId(targetId)) setTargetId(RESPONSE_QUESTION_OPTIONS[0]?.id ?? '');
    } else if (instrumentId && targetId !== instrumentId) {
      setTargetId(instrumentId);
    }
  }, [targetType, targetId, setTargetId, lockedTarget, notes, instrumentId]);

  const onFormSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const nextTargetType = lockedTarget?.targetType ?? targetType;
    const nextTargetId = lockedTarget?.targetId ?? targetId;
    const fieldErrors = validateCommentInput(
      {
        comment,
        targetType: mode === 'root' ? nextTargetType : undefined,
        targetId: mode === 'root' ? nextTargetId : undefined,
        severity: mode === 'root' ? severity : undefined,
      },
      {
        mode,
        noteIds: mode === 'root' && nextTargetType === 'note' ? (notes ?? []).map((note) => note.id) : undefined,
      },
    );
    setErrors(fieldErrors);
    setFormError(null);
    if (commentInputHasErrors(fieldErrors)) return;
    setSaving(true);
    try {
      await onSubmit({
        targetType: nextTargetType,
        targetId: nextTargetId,
        comment: comment.trim(),
        severity: severity as FeedbackSeverity,
      });
      clearComment();
      setErrors({});
    } catch (error) {
      setFormError(error instanceof Error && error.message ? error.message : 'Could not save that comment.');
    } finally {
      setSaving(false);
    }
  };

  const noteChoices = (notes ?? []).map((note) => ({ value: note.id, label: note.title }));
  const severitySelect = (
    <Select
      label="Severity"
      placeholder={null}
      options={SEVERITY_OPTIONS}
      value={severity}
      onChange={(event) => setSeverity(event.target.value)}
      error={errors.severity}
      disabled={busy}
      required
    />
  );

  return (
    <form className="inquiry-note-form" onSubmit={(event) => void onFormSubmit(event)} noValidate>
      {mode === 'root' && lockedTarget ? (
        <p className={styles.lockedNote}>On {lockedTarget.label}</p>
      ) : null}
      {mode === 'root' && !lockedTarget ? (
        <>
          <Select
            label="Target"
            placeholder={null}
            options={TARGET_OPTIONS}
            value={targetType}
            onChange={(event) => setTargetType(event.target.value as FeedbackTargetType)}
            error={errors.targetType}
            disabled={busy}
          />
          {targetType === 'note' ? (
            <Select
              label="Finding note"
              placeholder={notesLoading ? 'Loading notes…' : noteChoices.length ? null : 'No finding notes yet'}
              options={noteChoices}
              value={targetId}
              onChange={(event) => setTargetId(event.target.value)}
              error={errors.targetId}
              disabled={busy || noteChoices.length === 0}
              required
            />
          ) : null}
          {targetType === 'question' ? (
            <>
              <Select
                label="Question"
                placeholder={null}
                options={QUESTION_OPTIONS}
                value={targetId}
                onChange={(event) => setTargetId(event.target.value)}
                error={errors.targetId}
                disabled={busy}
                required
              />
              <QuestionWording questionId={targetId} />
            </>
          ) : null}
          {targetType === 'instrument' ? (
            <p className={styles.lockedNote}>Instrument {instrumentId || 'v1'}</p>
          ) : null}
        </>
      ) : null}
      {mode === 'root' ? severitySelect : null}
      <Textarea
        label={mode === 'reply' ? 'Reply' : 'Comment'}
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        required
        rows={4}
        error={errors.comment}
        helperText={`${comment.trim().length}/1000`}
        disabled={saving}
      />
      {formError ? (
        <p className="na-error" role="alert">
          {formError}
        </p>
      ) : null}
      <div className={`${styles.actions} adm-actions`}>
        <Button type="submit" variant={quietSubmit ? 'secondary' : 'primary'} loading={saving} disabled={busy}>
          {submitLabel || (mode === 'reply' ? 'Send reply' : 'Add review')}
        </Button>
      </div>
    </form>
  );
}
