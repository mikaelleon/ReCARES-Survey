'use client';

import {
  addDoc,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { getFirestoreDb } from '@/lib/firebase/config';
import { messageForFirestoreWriteError } from '@/lib/firebase/writeErrors';
import {
  DEFAULT_INSTRUMENT_VERSION,
  DEFAULT_SURVEY_CONFIG,
  effectiveSurveyStatus,
  isSurveyWindowStatus,
  normalizeInstrumentVersion,
  type SurveyConfig,
} from '@/survey/instrument';

const CONFIG_DOC = ['appConfig', 'survey'] as const;

export type SurveyConfigRecord = {
  config: SurveyConfig;
  /** False when `appConfig/survey` is absent (defaults apply). */
  exists: boolean;
  updatedAtMs: number | null;
};

function requireDb() {
  const db = getFirestoreDb();
  if (!db) throw new Error('Firebase is not configured. Add the project keys to .env.local.');
  return db;
}

function tsToMs(value: unknown): number | null {
  if (
    value &&
    typeof value === 'object' &&
    'toMillis' in value &&
    typeof (value as { toMillis: () => number }).toMillis === 'function'
  ) {
    const ms = (value as { toMillis: () => number }).toMillis();
    return Number.isFinite(ms) ? ms : null;
  }
  return null;
}

export function mapSurveyConfig(data: Record<string, unknown> | undefined): SurveyConfig {
  if (!data) return { ...DEFAULT_SURVEY_CONFIG };
  return {
    status: isSurveyWindowStatus(data.status) ? data.status : 'open',
    instrumentVersion: normalizeInstrumentVersion(data.instrumentVersion),
    residentMessage: typeof data.residentMessage === 'string' ? data.residentMessage : '',
    opensAt: tsToMs(data.opensAt),
    closesAt: tsToMs(data.closesAt),
    updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined,
  };
}

/**
 * Public read with existence metadata for admin CRUD.
 * Missing doc means the survey is open (existing deployments stay live).
 */
export async function getSurveyConfigRecord(): Promise<SurveyConfigRecord> {
  try {
    const db = getFirestoreDb();
    if (!db) {
      return { config: { ...DEFAULT_SURVEY_CONFIG }, exists: false, updatedAtMs: null };
    }
    const snap = await getDoc(doc(db, CONFIG_DOC[0], CONFIG_DOC[1]));
    if (!snap.exists()) {
      return { config: { ...DEFAULT_SURVEY_CONFIG }, exists: false, updatedAtMs: null };
    }
    const data = snap.data() as Record<string, unknown>;
    return {
      config: mapSurveyConfig(data),
      exists: true,
      updatedAtMs: tsToMs(data.updatedAt),
    };
  } catch {
    return { config: { ...DEFAULT_SURVEY_CONFIG }, exists: false, updatedAtMs: null };
  }
}

/**
 * Public read for residents. `status` is the *effective* status (schedule applied).
 * Missing doc means the survey is open (existing deployments stay live).
 */
export async function getSurveyConfig(): Promise<SurveyConfig> {
  const { config } = await getSurveyConfigRecord();
  return { ...config, status: effectiveSurveyStatus(config) };
}

export interface LiveSurveyConfig extends SurveyConfigRecord {
  /** Painted from the on-device copy; the server has not confirmed it yet. */
  fromCache: boolean;
}

/** Live view of `appConfig/survey` for admin screens. Returns the unsubscribe function. */
export function subscribeSurveyConfig(
  onNext: (live: LiveSurveyConfig) => void,
  onError: (error: Error) => void,
): () => void {
  const db = getFirestoreDb();
  if (!db) {
    onError(new Error('Firebase is not configured. Add the project keys to .env.local.'));
    return () => undefined;
  }
  return onSnapshot(
    doc(db, CONFIG_DOC[0], CONFIG_DOC[1]),
    { includeMetadataChanges: true },
    (snap) => {
      // "Not there" from an empty cache is not an answer yet: wait for the server.
      if (!snap.exists() && snap.metadata.fromCache) return;
      const data = snap.data({ serverTimestamps: 'estimate' }) as Record<string, unknown> | undefined;
      onNext({
        config: mapSurveyConfig(data),
        exists: snap.exists(),
        updatedAtMs: tsToMs(data?.updatedAt),
        fromCache: snap.metadata.fromCache,
      });
    },
    onError,
  );
}

export interface QuestionSetEntry {
  version: string;
  status: string;
  /** False when residents could not be shown this document even if it were published. */
  usable: boolean;
}

const INSTRUMENTS_COLLECTION = 'surveyInstruments';

/** Live list of saved question sets. Admin only. */
export function subscribeQuestionSets(
  onNext: (sets: QuestionSetEntry[], fromCache: boolean) => void,
): () => void {
  const db = getFirestoreDb();
  if (!db) return () => undefined;
  return onSnapshot(
    collection(db, INSTRUMENTS_COLLECTION),
    { includeMetadataChanges: true },
    (snap) => {
      onNext(
        snap.docs.map((item) => {
          const data = item.data() as Record<string, unknown>;
          return {
            version: item.id,
            status: typeof data.status === 'string' ? data.status : 'draft',
            usable: Array.isArray(data.steps) && data.steps.length > 0 && Array.isArray(data.questions),
          };
        }),
        snap.metadata.fromCache,
      );
    },
    () => undefined,
  );
}

export interface SurveyHistoryEntry {
  id: string;
  atMs: number | null;
  byName: string;
  summary: string;
}

const HISTORY_COLLECTION = 'surveyConfigHistory';

export function subscribeSurveyHistory(
  onNext: (entries: SurveyHistoryEntry[]) => void,
  max = 8,
  onError?: () => void,
): () => void {
  const db = getFirestoreDb();
  if (!db) return () => undefined;
  return onSnapshot(
    query(collection(db, HISTORY_COLLECTION), orderBy('at', 'desc'), limit(max)),
    (snap) => {
      onNext(
        snap.docs.map((item) => {
          const data = item.data({ serverTimestamps: 'estimate' }) as Record<string, unknown>;
          return {
            id: item.id,
            atMs: tsToMs(data.at),
            byName: typeof data.byName === 'string' ? data.byName : 'Superadmin',
            summary: typeof data.summary === 'string' ? data.summary : '',
          };
        }),
      );
    },
    () => (onError ? onError() : onNext([])),
  );
}

/** Best-effort audit trail. Not awaited, so it never holds up the change it describes. */
function logHistory(byUid: string, byName: string, summary: string): void {
  try {
    void addDoc(collection(requireDb(), HISTORY_COLLECTION), {
      byUid,
      byName,
      summary: summary.slice(0, 300),
      at: serverTimestamp(),
    }).catch(() => undefined);
  } catch {
    /* history is optional */
  }
}

export interface SurveyActor {
  uid: string;
  name: string;
}

function writeError(error: unknown, fallback: string): Error {
  return new Error(
    messageForFirestoreWriteError(error, fallback, { resourceHint: 'appConfig/survey' }),
  );
}

function assertOnline(): void {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('You’re offline, so nothing was changed. Reconnect and try again.');
  }
}

/**
 * Superadmin change to `appConfig/survey`.
 *
 * Uses a transaction on purpose: unlike `setDoc`, it is never queued on this device, so it either
 * reaches the server or fails. `change` is applied to the server's current settings, so fields
 * someone else edited in the meantime are not overwritten.
 */
export async function changeSurveyConfig(
  change: (current: SurveyConfig) => Partial<SurveyConfig>,
  by: SurveyActor,
  summary: string,
): Promise<void> {
  assertOnline();
  try {
    const db = requireDb();
    const ref = doc(db, CONFIG_DOC[0], CONFIG_DOC[1]);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const current = mapSurveyConfig(snap.data() as Record<string, unknown> | undefined);
      const next = { ...current, ...change(current) };
      const version = normalizeInstrumentVersion(next.instrumentVersion);

      // A new label must point at real questions, or responses would be stamped wrongly.
      if (version !== current.instrumentVersion) {
        const setRef = doc(db, INSTRUMENTS_COLLECTION, version);
        const set = await tx.get(setRef);
        const status = set.exists() ? set.data().status : null;
        if (status === 'archived') {
          tx.update(setRef, {
            status: 'published',
            updatedAt: serverTimestamp(),
            updatedBy: by.uid,
            updatedByName: by.name,
          });
        } else if (status !== 'published' && version !== DEFAULT_INSTRUMENT_VERSION) {
          throw new Error(`There is no published question set called ${version}.`);
        }
      }

      tx.set(
        ref,
        {
          status: next.status,
          instrumentVersion: version,
          residentMessage: next.residentMessage.trim().slice(0, 500),
          opensAt: next.opensAt != null ? Timestamp.fromMillis(next.opensAt) : null,
          closesAt: next.closesAt != null ? Timestamp.fromMillis(next.closesAt) : null,
          updatedBy: by.uid,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    });
  } catch (error) {
    throw writeError(error, 'Could not save survey settings.');
  }
  logHistory(by.uid, by.name, summary);
}

/** Publish the archived question set the live version already points at. */
export async function republishQuestionSet(version: string, by: SurveyActor): Promise<void> {
  assertOnline();
  try {
    const db = requireDb();
    const ref = doc(db, INSTRUMENTS_COLLECTION, version);
    await runTransaction(db, async (tx) => {
      const set = await tx.get(ref);
      if (!set.exists() || set.data().status !== 'archived') return;
      tx.update(ref, {
        status: 'published',
        updatedAt: serverTimestamp(),
        updatedBy: by.uid,
        updatedByName: by.name,
      });
    });
  } catch (error) {
    throw writeError(error, 'Could not publish the question set.');
  }
  logHistory(by.uid, by.name, `Question set ${version} published again`);
}

/**
 * Superadmin delete of `appConfig/survey`.
 * After delete, the app falls back to open + default instrument version.
 */
export async function resetSurveyConfig(by: SurveyActor): Promise<void> {
  assertOnline();
  try {
    const db = requireDb();
    await runTransaction(db, async (tx) => {
      tx.delete(doc(db, CONFIG_DOC[0], CONFIG_DOC[1]));
    });
  } catch (error) {
    throw writeError(error, 'Could not reset survey settings.');
  }
  logHistory(by.uid, by.name, `Reset to defaults (open, question set ${DEFAULT_INSTRUMENT_VERSION}).`);
}
