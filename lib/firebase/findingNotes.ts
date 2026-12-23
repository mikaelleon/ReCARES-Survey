'use client';

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirestoreDb } from '@/lib/firebase/config';
import { messageForFirestoreWriteError, requireDocumentId } from '@/lib/firebase/writeErrors';
import { getQuestionById, isKnownQuestionId } from '@/lib/admin/questionIndex';
import { DEFAULT_INSTRUMENT } from '@/survey/defaultInstrument';
import { DRAFT_INSTRUMENT_V4 } from '@/survey/draftInstrumentV4';

export const FINDING_TAGS = ['barrier', 'theme', 'anomaly', 'recommendation'] as const;
export type FindingTag = (typeof FINDING_TAGS)[number];

export const FINDING_STATUSES = ['draft', 'reviewed', 'final'] as const;
export type FindingStatus = (typeof FINDING_STATUSES)[number];

export const FINDING_TAG_LABELS: Record<FindingTag, string> = {
  barrier: 'Barrier',
  theme: 'Theme',
  anomaly: 'Anomaly',
  recommendation: 'Recommendation',
};

export const FINDING_STATUS_LABELS: Record<FindingStatus, string> = {
  draft: 'Draft',
  reviewed: 'Reviewed',
  final: 'Final',
};

export const MAX_NOTES_PER_AUTHOR = 100;

/** Bundled survey versions, oldest first. */
const INSTRUMENTS = [DEFAULT_INSTRUMENT, DRAFT_INSTRUMENT_V4];

/** Survey codes each Responses chart is built from (see lib/admin/mapSurveyResponse.ts). */
const CHART_SOURCES: Record<string, string[]> = {
  phase: ['A2'],
  resident: ['A1'],
  pwd: ['A4'],
  gated: [],
  'comm-by-resident': ['F1', 'F2', 'F3', 'F4'],
  s2_adequacy: ['F1'],
  s2_frequency: ['F2'],
  s2_satisfaction: ['F3'],
  s2_effectiveness: ['F4'],
  s2_agreement: ['F7', 'F5'],
};

export interface LinkedQuestion {
  /** Chart title, or the question itself when the id is a survey code. */
  title: string;
  /** The wording residents saw, one entry per distinct code and text. */
  wording: { code: string; text: string; versions: string[] }[];
  /** Versions that do not ask any of the source questions. */
  notAsked: string[];
}

/**
 * What a saved question id means. Ids are Responses chart ids ("s2_adequacy") or survey
 * codes ("A1"). Returns null for an id neither knows.
 */
export function linkedQuestion(id: string): LinkedQuestion | null {
  const chart = getQuestionById(id);
  const codes = chart ? CHART_SOURCES[id] ?? [] : [id];
  const wording: LinkedQuestion['wording'] = [];
  const notAsked: string[] = [];
  for (const instrument of INSTRUMENTS) {
    let asked = false;
    for (const code of codes) {
      const question = instrument.questions.find((q) => q.code === code);
      if (!question) continue;
      asked = true;
      const same = wording.find((w) => w.code === code && w.text === question.text);
      if (same) same.versions.push(instrument.version);
      else wording.push({ code, text: question.text, versions: [instrument.version] });
    }
    if (!asked && codes.length > 0) notAsked.push(instrument.version);
  }
  if (chart) return { title: chart.title, wording, notAsked };
  const latest = wording[wording.length - 1];
  return latest ? { title: `${latest.code} · ${latest.text}`, wording, notAsked } : null;
}

export function questionTitle(id: string): string {
  return linkedQuestion(id)?.title ?? `Unknown question (${id})`;
}

const OFFLINE_MESSAGE = 'You’re offline, so nothing was saved. Reconnect and try again.';
const UNCONFIRMED_MESSAGE =
  'The server has not confirmed this yet. It may still save when your connection recovers, so check the list before trying again.';

/**
 * Firestore write promises only settle once the server answers. Refuse to queue a write
 * while offline, and stop waiting on a dead connection instead of spinning or claiming success.
 */
export async function confirmedWrite<T>(write: () => Promise<T>, timeoutMs = 15000): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error(OFFLINE_MESSAGE);
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      write(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(UNCONFIRMED_MESSAGE)), timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export interface FindingNoteInput {
  title: string;
  body: string;
  tag: string;
  status: string;
  questionId: string;
}

export interface FindingNoteFieldErrors {
  title?: string;
  body?: string;
  tag?: string;
  status?: string;
  questionId?: string;
  form?: string;
}

export interface FindingNoteRow {
  id: string;
  title: string;
  body: string;
  tag: FindingTag;
  status: FindingStatus;
  questionId: string;
  authorUid: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
  createdMs: number;
  updatedMs: number;
  /** Written on this device but not yet confirmed by the server. */
  pending?: boolean;
}

function requireDb() {
  const db = getFirestoreDb();
  if (!db) throw new Error('Firebase is not configured. Add the project keys to .env.local.');
  return db;
}

function tsToMs(value: unknown): number {
  if (
    value &&
    typeof value === 'object' &&
    'toMillis' in value &&
    typeof (value as Timestamp).toMillis === 'function'
  ) {
    try {
      return (value as Timestamp).toMillis();
    } catch {
      return 0;
    }
  }
  return 0;
}

export function isFindingTag(value: unknown): value is FindingTag {
  return typeof value === 'string' && (FINDING_TAGS as readonly string[]).includes(value);
}

export function isFindingStatus(value: unknown): value is FindingStatus {
  return typeof value === 'string' && (FINDING_STATUSES as readonly string[]).includes(value);
}

/**
 * Pure validation for create/update forms. Returns field errors; empty object when valid.
 */
export function validateNoteInput(
  input: FindingNoteInput,
  options?: { requireDraftStatus?: boolean },
): FindingNoteFieldErrors {
  const errors: FindingNoteFieldErrors = {};
  const title = input.title.trim();
  const body = input.body.trim();
  const questionId = input.questionId.trim();

  if (title.length < 3 || title.length > 100) {
    errors.title = 'Title must be 3–100 characters.';
  }
  if (body.length < 10 || body.length > 2000) {
    errors.body = 'Body must be 10–2000 characters.';
  }
  if (!isFindingTag(input.tag)) {
    errors.tag = 'Choose a valid tag.';
  }
  if (!isFindingStatus(input.status)) {
    errors.status = 'Choose a valid status.';
  } else if (options?.requireDraftStatus && input.status !== 'draft') {
    errors.status = 'New notes must start as draft.';
  }
  if (!questionId || !(isKnownQuestionId(questionId) || linkedQuestion(questionId))) {
    errors.questionId = 'Choose a known survey question.';
  }
  return errors;
}

export function mapFindingNote(
  id: string,
  data: Record<string, unknown>,
): FindingNoteRow | null {
  if (!isFindingTag(data.tag) || !isFindingStatus(data.status)) return null;
  const title = typeof data.title === 'string' ? data.title : '';
  const body = typeof data.body === 'string' ? data.body : '';
  const questionId = typeof data.questionId === 'string' ? data.questionId : '';
  const authorUid = typeof data.authorUid === 'string' ? data.authorUid : '';
  if (!title || !body || !questionId || !authorUid) return null;
  const createdMs = tsToMs(data.createdAt);
  const updatedMs = tsToMs(data.updatedAt) || createdMs;
  return {
    id,
    title,
    body,
    tag: data.tag,
    status: data.status,
    questionId,
    authorUid,
    authorName: typeof data.authorName === 'string' ? data.authorName : 'Team',
    createdAt: createdMs ? new Date(createdMs).toISOString() : '',
    updatedAt: updatedMs ? new Date(updatedMs).toISOString() : '',
    createdMs,
    updatedMs,
  };
}

/** Live query — newest updates first. */
export function subscribeNotes(
  onRows: (rows: FindingNoteRow[]) => void,
  onError: (message: string) => void,
): Unsubscribe {
  const db = getFirestoreDb();
  if (!db) {
    onError('Firebase is not configured. Add the project keys to .env.local.');
    return () => undefined;
  }
  const q = query(collection(db, 'findingNotes'), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snap) => {
      // An empty cache is not an empty log: wait for the server before saying so.
      if (snap.metadata.fromCache && snap.empty) return;
      const rows: FindingNoteRow[] = [];
      for (const item of snap.docs) {
        const row = mapFindingNote(item.id, item.data({ serverTimestamps: 'estimate' }));
        if (row) rows.push({ ...row, pending: item.metadata.hasPendingWrites });
      }
      onRows(rows);
    },
    (error) => {
      onError(
        messageForFirestoreWriteError(error, 'Could not load finding notes.', {
          resourceHint: 'findingNotes',
        }),
      );
    },
  );
}

export async function listNotesByAuthor(authorUid: string): Promise<FindingNoteRow[]> {
  const db = requireDb();
  const q = query(collection(db, 'findingNotes'), where('authorUid', '==', authorUid));
  const snap = await getDocs(q);
  return snap.docs
    .map((item) => mapFindingNote(item.id, item.data() as Record<string, unknown>))
    .filter((row): row is FindingNoteRow => Boolean(row));
}

function normalizeTitleKey(title: string): string {
  return title.trim().toLowerCase();
}

async function assertAuthorLimits(
  authorUid: string,
  title: string,
  questionId: string,
  excludeId?: string,
): Promise<void> {
  const mine = await listNotesByAuthor(authorUid);
  const others = excludeId ? mine.filter((n) => n.id !== excludeId) : mine;
  if (others.length >= MAX_NOTES_PER_AUTHOR) {
    throw new Error(`You can save at most ${MAX_NOTES_PER_AUTHOR} finding notes.`);
  }
  const key = normalizeTitleKey(title);
  const dup = others.find(
    (n) => n.questionId === questionId && normalizeTitleKey(n.title) === key,
  );
  if (dup) {
    throw new Error('You already have a note with this title for that question.');
  }
}

export async function createNote(
  input: FindingNoteInput,
  author: { uid: string; name: string },
): Promise<string> {
  const errors = validateNoteInput(input, { requireDraftStatus: true });
  if (Object.keys(errors).length > 0) {
    throw new Error(errors.form || errors.title || errors.body || 'Fix the highlighted fields.');
  }
  try {
    return await confirmedWrite(async () => {
      const db = requireDb();
      const title = input.title.trim();
      const body = input.body.trim();
      const questionId = input.questionId.trim();
      await assertAuthorLimits(author.uid, title, questionId);
      const ref = await addDoc(collection(db, 'findingNotes'), {
        title,
        body,
        tag: input.tag,
        status: 'draft',
        questionId,
        authorUid: author.uid,
        authorName: author.name.trim() || 'Team',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return ref.id;
    });
  } catch (error) {
    throw new Error(
      messageForFirestoreWriteError(error, 'Could not create that finding note.', {
        resourceHint: 'findingNotes',
      }),
    );
  }
}

export async function updateNote(
  id: string,
  input: FindingNoteInput,
  existing: FindingNoteRow,
  editorUid: string,
  isSuperadmin: boolean,
): Promise<void> {
  if (existing.authorUid !== editorUid && !isSuperadmin) {
    throw new Error('You can only edit your own finding notes.');
  }
  if (existing.status === 'final') {
    const onlyUnlock =
      input.status === 'draft' &&
      input.title.trim() === existing.title &&
      input.body.trim() === existing.body &&
      input.tag === existing.tag &&
      input.questionId.trim() === existing.questionId;
    if (!onlyUnlock) {
      throw new Error('Final notes are locked. Revert status to draft before editing.');
    }
  }

  const errors = validateNoteInput(input);
  if (Object.keys(errors).length > 0) {
    throw new Error(errors.form || errors.title || errors.body || 'Fix the highlighted fields.');
  }

  try {
    await confirmedWrite(async () => {
    const db = requireDb();
    const docId = requireDocumentId(id, 'finding note');
    const title = input.title.trim();
    const body = input.body.trim();
    const questionId = input.questionId.trim();
    await assertAuthorLimits(existing.authorUid, title, questionId, docId);

    if (existing.status === 'final' && input.status === 'draft') {
      await updateDoc(doc(db, 'findingNotes', docId), {
        status: 'draft',
        updatedAt: serverTimestamp(),
      });
      return;
    }

    await updateDoc(doc(db, 'findingNotes', docId), {
      title,
      body,
      tag: input.tag,
      status: input.status,
      questionId,
      updatedAt: serverTimestamp(),
    });
    });
  } catch (error) {
    throw new Error(
      messageForFirestoreWriteError(error, 'Could not update that finding note.', {
        resourceHint: 'findingNotes',
      }),
    );
  }
}

export async function deleteNote(
  id: string,
  existing: FindingNoteRow,
  editorUid: string,
  isSuperadmin: boolean,
): Promise<void> {
  if (existing.authorUid !== editorUid && !isSuperadmin) {
    throw new Error('You can only delete your own finding notes.');
  }
  if (existing.status === 'final') {
    throw new Error('Final notes cannot be deleted. Revert status to draft first.');
  }
  try {
    await confirmedWrite(async () => {
    const db = requireDb();
    const docId = requireDocumentId(id, 'finding note');
    // Review threads point at the note; deleting it would orphan them.
    const threads = await getDocs(
      query(
        collection(db, 'adviserFeedback'),
        where('targetType', '==', 'note'),
        where('targetId', '==', docId),
        limit(1),
      ),
    );
    if (!threads.empty) {
      throw new Error(
        'This note has adviser review threads. Resolve and delete those threads first, then delete the note.',
      );
    }
    await deleteDoc(doc(db, 'findingNotes', docId));
    });
  } catch (error) {
    throw new Error(
      messageForFirestoreWriteError(error, 'Could not delete that finding note.', {
        resourceHint: 'findingNotes',
      }),
    );
  }
}
