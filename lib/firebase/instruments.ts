'use client';

import { doc, getDoc } from 'firebase/firestore';
import { getFirestoreDb } from '@/lib/firebase/config';
import { DEFAULT_INSTRUMENT } from '@/survey/defaultInstrument';
import { DRAFT_INSTRUMENT_V4 } from '@/survey/draftInstrumentV4';
import { DEFAULT_INSTRUMENT_VERSION, type SurveyConfig } from '@/survey/instrument';
import type { Instrument, InstrumentStatus, QuestionDef, StepDef } from '@/survey/model';

const COLLECTION = 'surveyInstruments';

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

function isStatus(value: unknown): value is InstrumentStatus {
  return value === 'draft' || value === 'published' || value === 'archived';
}

export function fromDocument(id: string, data: Record<string, unknown>): Instrument | null {
  if (!Array.isArray(data.steps) || !Array.isArray(data.questions)) return null;
  const translations: Record<string, string> = {};
  if (Array.isArray(data.translations)) {
    for (const row of data.translations as Array<{ en?: unknown; fil?: unknown }>) {
      if (typeof row?.en === 'string' && typeof row?.fil === 'string') translations[row.en] = row.fil;
    }
  }
  return {
    version: typeof data.version === 'string' ? data.version : id,
    status: isStatus(data.status) ? data.status : 'draft',
    title: typeof data.title === 'string' ? data.title : undefined,
    steps: data.steps as StepDef[],
    questions: data.questions as QuestionDef[],
    translations,
    baseVersion: typeof data.baseVersion === 'string' ? data.baseVersion : undefined,
    updatedBy: typeof data.updatedByName === 'string' ? data.updatedByName : undefined,
    updatedAtMs: tsToMs(data.updatedAt),
    publishedAtMs: tsToMs(data.publishedAt),
  };
}

/**
 * Instrument residents should see. Falls back to the bundled v1 when no published
 * document exists for the configured version (older deployments, or a label-only version).
 */
export async function loadLiveInstrument(config: SurveyConfig): Promise<Instrument> {
  const label = config.instrumentVersion || DEFAULT_INSTRUMENT_VERSION;
  try {
    const db = getFirestoreDb();
    if (db) {
      const snap = await getDoc(doc(db, COLLECTION, label));
      if (snap.exists()) {
        const inst = fromDocument(snap.id, snap.data() as Record<string, unknown>);
        if (inst && inst.status === 'published' && inst.steps.length > 0) return inst;
      }
    }
  } catch {
    /* fall through to the bundled copy */
  }
  return { ...DEFAULT_INSTRUMENT, version: label };
}

export async function getInstrument(version: string): Promise<Instrument | null> {
  try {
    const db = requireDb();
    const snap = await getDoc(doc(db, COLLECTION, version));
    if (snap.exists()) return fromDocument(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    if (version !== DEFAULT_INSTRUMENT.version && version !== DRAFT_INSTRUMENT_V4.version) throw error;
  }
  if (version === DEFAULT_INSTRUMENT.version) return structuredClone(DEFAULT_INSTRUMENT);
  if (version === DRAFT_INSTRUMENT_V4.version) return structuredClone(DRAFT_INSTRUMENT_V4);
  return null;
}
