'use client';

import {
  collection,
  arrayUnion,
  deleteDoc,
  doc,
  onSnapshot,
  updateDoc,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirestoreDb } from '@/lib/firebase/config';
import { messageForFirestoreWriteError, requireDocumentId } from '@/lib/firebase/writeErrors';
import { isAddressAs, type AddressAs } from '@/lib/interviewAddress';
import type {
  InterviewContactStatus,
  InterviewInvitation,
  InterviewNote,
} from '@/survey/schema';

export type InterviewInviteRow = InterviewInvitation & {
  id: string;
  addressAs?: AddressAs;
  preferredName?: string;
  /** A change to this invite is still only on this device. */
  pending?: boolean;
};

/** `saved`: the server acknowledged it. `queued`: still waiting on this device. */
export type WriteOutcome = 'saved' | 'queued';

/**
 * Firestore applies a write locally at once but resolves only when the server has it, so an
 * unreachable server would leave the button spinning forever. Offline, nothing is written at all.
 * With no acknowledgement in `waitMs` the write is reported as queued, never as saved;
 * `onLateError` hears about a rejection that arrives after that.
 */
export function confirmWrite(
  start: () => Promise<void>,
  onLateError?: (error: unknown) => void,
  waitMs = 8000,
): Promise<WriteOutcome> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return Promise.reject(new Error('You’re offline, so nothing was changed. Reconnect and try again.'));
  }
  return new Promise((resolve, reject) => {
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      resolve('queued');
    }, waitMs);
    start().then(
      () => {
        clearTimeout(timer);
        resolve('saved');
      },
      (error) => {
        clearTimeout(timer);
        if (timedOut) onLateError?.(error);
        else reject(error);
      },
    );
  });
}

function requireDb() {
  const db = getFirestoreDb();
  if (!db) throw new Error('Firebase is not configured. Add the project keys to .env.local.');
  return db;
}

function asTimestampString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as Timestamp).toDate === 'function'
  ) {
    try {
      return (value as Timestamp).toDate().toISOString();
    } catch {
      return '';
    }
  }
  return '';
}

function normalizeStatus(raw: unknown): InterviewContactStatus {
  if (
    raw === 'pending_confirmation' ||
    raw === 'confirmed' ||
    raw === 'withdrawn' ||
    raw === 'not_contacted'
  ) {
    return raw;
  }
  return 'not_contacted';
}

function mapNote(raw: unknown): InterviewNote | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  const text = typeof item.text === 'string' ? item.text.trim() : '';
  if (!text) return null;
  return {
    id: typeof item.id === 'string' ? item.id : `note-${asTimestampString(item.at) || Date.now()}`,
    text: text.slice(0, 2000),
    at: asTimestampString(item.at) || new Date().toISOString(),
    byUid: typeof item.byUid === 'string' ? item.byUid : '',
    byName: typeof item.byName === 'string' ? item.byName : 'Team',
  };
}

function mapDoc(id: string, data: Record<string, unknown>): InterviewInviteRow {
  const preferredTime = data.preferredTime;
  const timeOk =
    preferredTime === 'Morning' ||
    preferredTime === 'Afternoon' ||
    preferredTime === 'Evening' ||
    preferredTime === 'Other'
      ? preferredTime
      : 'Other';

  const notes = Array.isArray(data.notes)
    ? data.notes.map(mapNote).filter((n): n is InterviewNote => Boolean(n))
    : [];

  return {
    id,
    email: typeof data.email === 'string' ? data.email : '',
    preferredName: typeof data.preferredName === 'string' ? data.preferredName.slice(0, 80) : undefined,
    addressAs: isAddressAs(data.addressAs) ? data.addressAs : undefined,
    interviewFormat: data.interviewFormat === 'Face-to-face' ? 'Face-to-face' : 'Online',
    preferredDays: Array.isArray(data.preferredDays)
      ? data.preferredDays.filter((d): d is string => typeof d === 'string')
      : [],
    preferredDate: typeof data.preferredDate === 'string' ? data.preferredDate : undefined,
    preferredClock: typeof data.preferredClock === 'string' ? data.preferredClock : undefined,
    preferredTime: timeOk,
    preferredTimeOther:
      typeof data.preferredTimeOther === 'string' ? data.preferredTimeOther : undefined,
    submittedAt: asTimestampString(data.submittedAt),
    contactStatus: normalizeStatus(data.contactStatus),
    confirmedDateTime:
      typeof data.confirmedDateTime === 'string' ? data.confirmedDateTime : undefined,
    notes,
  };
}

/**
 * Live list of interviewInterest docs (contact fields only, never survey answers).
 * The saved copy paints first, then server changes arrive quietly.
 */
export function watchInterviewInvites(
  onRows: (rows: InterviewInviteRow[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  const db = requireDb();
  return onSnapshot(
    collection(db, 'interviewInterest'),
    { includeMetadataChanges: true },
    (snap) => {
      // An empty saved copy is not yet an answer: keep loading until the server replies.
      if (snap.empty && snap.metadata.fromCache) return;
      const rows: InterviewInviteRow[] = snap.docs.map((item) => ({
        ...mapDoc(item.id, item.data() as Record<string, unknown>),
        pending: item.metadata.hasPendingWrites,
      }));
      rows.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
      onRows(rows);
    },
    onError,
  );
}

export async function updateInterviewContactStatus(
  id: string,
  contactStatus: InterviewContactStatus,
): Promise<void> {
  const db = requireDb();
  const payload: Record<string, unknown> = { contactStatus };
  if (contactStatus === 'confirmed') {
    payload.confirmedDateTime = new Date().toISOString();
  }
  await updateDoc(doc(db, 'interviewInterest', id), payload);
}

export async function addInterviewNote(
  id: string,
  note: Omit<InterviewNote, 'id' | 'at'> & { text: string },
): Promise<void> {
  const db = requireDb();
  const next: InterviewNote = {
    id: typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `n-${Date.now()}`,
    text: note.text.trim().slice(0, 2000),
    at: new Date().toISOString(),
    byUid: note.byUid,
    byName: note.byName.trim() || 'Team',
  };
  if (!next.text) return;
  await updateDoc(doc(db, 'interviewInterest', id), {
    // Appends on the server, so two people adding notes never overwrite each other.
    notes: arrayUnion(next),
  });
}

export async function deleteInterviewInvite(id: string): Promise<void> {
  try {
    const db = requireDb();
    const docId = requireDocumentId(id, 'interview invite');
    await deleteDoc(doc(db, 'interviewInterest', docId));
  } catch (error) {
    throw new Error(
      messageForFirestoreWriteError(error, 'Could not delete that interview invite.', {
        resourceHint: 'interviewInterest',
      }),
    );
  }
}
