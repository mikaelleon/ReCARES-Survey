'use client';

import { FormEvent, useEffect, useState } from 'react';
import { QuestionWording } from '@/components/admin/notes/QuestionWording';
import { Button, Select, TextInput, Textarea } from '@/components/admin/ui';
import { RESPONSE_QUESTION_OPTIONS } from '@/lib/admin/questionIndex';
import {
  FINDING_STATUS_LABELS,
  FINDING_STATUSES,
  FINDING_TAG_LABELS,
  FINDING_TAGS,
  questionTitle,
  validateNoteInput,
  type FindingNoteInput,
  type FindingNoteRow,
  type FindingStatus,
  type FindingTag,
} from '@/lib/firebase/findingNotes';

const TAG_OPTIONS = FINDING_TAGS.map((t) => ({ value: t, label: FINDING_TAG_LABELS[t] }));
const STATUS_OPTIONS = FINDING_STATUSES.map((s) => ({ value: s, label: FINDING_STATUS_LABELS[s] }));
const QUESTION_OPTIONS = RESPONSE_QUESTION_OPTIONS.map((q) => ({ value: q.id, label: q.title }));

/**
 * Create / edit form for a finding note.
 */
export function FindingNoteForm({
  mode,
  initial,
  presetQuestionId,
  lockedFinal,
  busy,
  onSubmit,
  onCancel,
  onDirtyChange,
}: {
  mode: 'create' | 'edit';
  initial?: FindingNoteRow | null;
  presetQuestionId?: string | null;
  lockedFinal?: boolean;
  busy: boolean;
  onSubmit: (input: FindingNoteInput) => Promise<void>;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  // The parent keys this form by note, so these initial values never need re-syncing.
  const [start] = useState(() => ({
    title: initial?.title ?? '',
    body: initial?.body ?? '',
    tag: (initial?.tag ?? 'theme') as FindingTag,
    status: (initial?.status ?? 'draft') as FindingStatus,
    questionId: initial?.questionId || presetQuestionId || '',
  }));
  const [title, setTitle] = useState(start.title);
  const [body, setBody] = useState(start.body);
  const [tag, setTag] = useState(start.tag);
  const [status, setStatus] = useState(start.status);
  const [questionId, setQuestionId] = useState(start.questionId);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const unlockOnly = Boolean(lockedFinal);

  const dirty =
    !unlockOnly &&
    (title !== start.title ||
      body !== start.body ||
      tag !== start.tag ||
      status !== start.status ||
      questionId !== start.questionId);
  useEffect(() => {
    onDirtyChange(dirty);
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, onDirtyChange]);

  const questionOptions =
    questionId && !QUESTION_OPTIONS.some((o) => o.value === questionId)
      ? [...QUESTION_OPTIONS, { value: questionId, label: questionTitle(questionId) }]
      : QUESTION_OPTIONS;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const input: FindingNoteInput = unlockOnly && initial
      ? {
          title: initial.title,
          body: initial.body,
          tag: initial.tag,
          questionId: initial.questionId,
          status: 'draft',
        }
      : { title, body, tag, status, questionId };
    const errors = validateNoteInput(input, {
      requireDraftStatus: mode === 'create',
    });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors as Record<string, string>);
      setFormError(null);
      return;
    }
    setFieldErrors({});
    setFormError(null);
    try {
      await onSubmit(input);
    } catch (err) {
      setFormError(err instanceof Error && err.message ? err.message : 'Could not save note.');
    }
  };

  return (
    <form className="finding-note-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
      {unlockOnly ? (
        <p className="finding-note-form__banner" role="status">
          This note is <strong>final</strong>. Revert to draft to edit title, body, tag, or question.
        </p>
      ) : null}
      <TextInput
        id="finding-title"
        label="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        error={fieldErrors.title ?? null}
        disabled={busy || unlockOnly}
        required
      />
      <Textarea
        id="finding-body"
        label="Finding"
        value={body}
        rows={6}
        onChange={(e) => setBody(e.target.value)}
        error={fieldErrors.body ?? null}
        disabled={busy || unlockOnly}
        helperText="10–2000 characters. Link the note to one Responses question."
      />
      <Select
        id="finding-tag"
        label="Tag"
        placeholder={null}
        options={TAG_OPTIONS}
        value={tag}
        onChange={(e) => setTag(e.target.value as FindingTag)}
        error={fieldErrors.tag ?? null}
        disabled={busy || unlockOnly}
      />
      <Select
        id="finding-question"
        label="Linked question"
        placeholder="Choose a question"
        options={questionOptions}
        value={questionId}
        onChange={(e) => setQuestionId(e.target.value)}
        error={fieldErrors.questionId ?? null}
        disabled={busy || unlockOnly}
      />
      <QuestionWording questionId={questionId} />
      <Select
        id="finding-status"
        label="Status"
        placeholder={null}
        options={unlockOnly ? STATUS_OPTIONS.slice(0, 1) : STATUS_OPTIONS}
        value={unlockOnly ? 'draft' : status}
        onChange={(e) => setStatus(e.target.value as FindingStatus)}
        error={fieldErrors.status ?? null}
        disabled={busy || mode === 'create'}
        helperText={
          mode === 'create'
            ? 'New notes start as draft.'
            : 'Final locks editing until you revert to draft.'
        }
      />
      {formError ? (
        <p className="na-error" role="alert">
          {formError}
        </p>
      ) : null}
      <div className="finding-note-form__actions adm-actions">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" loading={busy}>
          {mode === 'create' ? 'Create note' : unlockOnly ? 'Revert to draft' : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}
