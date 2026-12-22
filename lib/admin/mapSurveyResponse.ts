import { isHomeownerBranch, isTenantBranch, showAC1, showDeviceDependentItems, showP2P3 } from '@/survey/branching';
import type { SurveyAnswers, SurveyResponseDocument } from '@/survey/schema';
import type { LikertValue, SampleRecord, SampleSection2 } from '@/lib/admin/sampleResponses';

const A1_LABELS: Record<number, string> = {
  1: 'Homeowner living in the unit',
  2: 'OFW homeowner',
  3: 'Absentee homeowner',
  4: 'Family or household member of a homeowner',
  5: 'Tenant or lessee',
  6: 'Family or household member of a tenant or lessee',
};

function asLikert(value: unknown, fallback: LikertValue = 3): LikertValue {
  const n = typeof value === 'number' ? value : Number(value);
  if (n === 1 || n === 2 || n === 3 || n === 4 || n === 5) return n;
  return fallback;
}

/** Like asLikert, but a missing or invalid answer stays null instead of becoming a neutral 3. */
function asLikertOrNull(value: unknown): LikertValue | null {
  const n = typeof value === 'number' ? value : Number(value);
  return n === 1 || n === 2 || n === 3 || n === 4 || n === 5 ? n : null;
}

function formatTs(iso: string): string {
  // Date-only YYYY-MM-DD → local calendar day (avoid UTC midnight shift).
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso)
    ? new Date(`${iso}T12:00:00`)
    : new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return d.toLocaleDateString('en-PH', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return d.toLocaleString('en-PH', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

/** Codes whose consumers call array methods on the value. */
const ARRAY_CODES = new Set(['B1', 'O1', 'CC25', 'AC1', 'F8', 'F9', 'P1', 'H1', 'T1']);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === null || Object.getPrototypeOf(proto) === null;
}

function isScalar(value: unknown): value is string | number | boolean {
  return typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value);
}

/**
 * Anyone can create a response document, so keep only the shapes the survey writes:
 * scalars, lists of scalars, and the one-level `...Details` map. Everything else is dropped.
 */
export function sanitizeAnswers(raw: unknown): Partial<SurveyAnswers> {
  const out: Record<string, unknown> = {};
  if (!isPlainObject(raw)) return out as Partial<SurveyAnswers>;
  for (const [key, value] of Object.entries(raw)) {
    if (key === '__proto__') continue;
    if (Array.isArray(value)) {
      out[key] = value.filter(isScalar);
    } else if (ARRAY_CODES.has(key)) {
      continue;
    } else if (isScalar(value)) {
      out[key] = value;
    } else if (key.endsWith('Details') && isPlainObject(value)) {
      const details: Record<string, unknown> = {};
      for (const [name, pick] of Object.entries(value)) {
        if (name === '__proto__') continue;
        if (Array.isArray(pick)) details[name] = pick.filter((p) => typeof p === 'string');
        else if (typeof pick === 'string') details[name] = pick;
      }
      out[key] = details;
    }
  }
  return out as Partial<SurveyAnswers>;
}

/**
 * Map raw collection docs to dashboard rows, newest first. The row id is always the real
 * document id (a `responseId` inside the document can point at someone else's), and every
 * field is type-checked before use.
 */
export function mapResponseDocs(docs: { id: string; data: () => unknown }[]): SampleRecord[] {
  return docs
    .map((item) => {
      const raw = item.data();
      const data: Record<string, unknown> = isPlainObject(raw) ? raw : {};
      return mapSurveyDocToSample({
        responseId: item.id,
        submittedDate: typeof data.submittedDate === 'string' ? data.submittedDate : '',
        status: data.status === 'partial' ? 'partial' : 'complete',
        lastStepReached: Number.isFinite(data.lastStepReached) ? (data.lastStepReached as number) : 0,
        deviceClass: data.deviceClass === 'computer' ? 'computer' : 'phone',
        answers: sanitizeAnswers(data.answers),
        instrumentVersion:
          typeof data.instrumentVersion === 'string' ? data.instrumentVersion : undefined,
      } as SurveyResponseDocument);
    })
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
    .slice(0, 500);
}

/**
 * Map a Firestore needsAssessmentResponses doc into dashboard SampleRecord shape.
 */
export function mapSurveyDocToSample(
  doc: SurveyResponseDocument,
  language: 'EN' | 'FIL' = 'EN',
): SampleRecord {
  const a = sanitizeAnswers(doc.answers);
  const section2: SampleSection2 = {
    s2_adequacy: asLikert(a.F1),
    s2_frequency: asLikertOrNull(a.F2),
    s2_satisfaction: asLikertOrNull(a.F3),
    s2_effectiveness: asLikert(a.F4),
    s2_agreement: asLikert(a.F7 ?? a.F5),
  };

  const pwd = a.A4 === 'yes' ? 'Yes' : 'No';
  const resident =
    typeof a.A1 === 'number' && A1_LABELS[a.A1]
      ? A1_LABELS[a.A1]
      : 'Not sure';

  return {
    id: doc.responseId,
    submittedAt: doc.submittedDate,
    ts: formatTs(doc.submittedDate),
    phase: typeof a.A2 === 'string' ? a.A2 : 'Not sure',
    resident,
    pwd,
    homeowner: isHomeownerBranch(a),
    tenant: isTenantBranch(a),
    accessibility: showAC1(a),
    permitsExtended: showP2P3(a),
    deviceDependent: showDeviceDependentItems(a),
    language,
    section2,
    answers: a,
    deviceClass: doc.deviceClass === 'computer' ? 'computer' : 'phone',
    status: doc.status === 'partial' ? 'partial' : 'complete',
    instrumentVersion: doc.instrumentVersion,
    screeningNotes: [
      `Status ${doc.status}`,
      `Last step ${doc.lastStepReached}`,
      `Device ${doc.deviceClass}`,
      doc.instrumentVersion ? `Instrument ${doc.instrumentVersion}` : 'Instrument version not stored',
    ],
  };
}
