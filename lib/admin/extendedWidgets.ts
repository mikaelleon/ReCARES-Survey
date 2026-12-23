/**
 * Extended Summary widgets (F/B/S/P/C/AC/O/R/IV + response health).
 * All metrics read from the same SampleRecord set as Responses (live Firestore).
 *
 * Intentionally deferred — submissions-over-time trend chart:
 * With single-digit response volume a daily/weekly trend is mostly empty days and
 * would mislead. Add to the picker only once volume supports a meaningful series.
 */

import type { CountBucket } from '@/lib/admin/analytics';
import type { SampleRecord } from '@/lib/admin/sampleResponses';
import { O1_CATEGORIES, O1_V2_EXTRA_CATEGORIES } from '@/survey/o1';

export const EXTENDED_WIDGET_IDS = [
  'top-features',
  'digital-feasibility',
  'service-quality',
  'wait-time',
  'street-closure',
  'accessibility-needs',
  'open-problems',
  'registration-ai',
  'interview-recruitment',
  'response-health',
] as const;

export type ExtendedWidgetId = (typeof EXTENDED_WIDGET_IDS)[number];

/** Pre-selected for new admins only — existing admins keep their stored list. */
export const DEFAULT_EXTENDED_WIDGETS: ExtendedWidgetId[] = ['top-features'];

/** Full-width Summary row (alongside gated / comm-by-resident). */
export const EXTENDED_FULL_IDS: ExtendedWidgetId[] = [
  'top-features',
  'street-closure',
  'accessibility-needs',
  'open-problems',
  'registration-ai',
];

/** Compact / half-width cards. */
export const EXTENDED_COMPACT_IDS: ExtendedWidgetId[] = [
  'digital-feasibility',
  'service-quality',
  'wait-time',
  'interview-recruitment',
  'response-health',
];

export function isExtendedWidgetId(id: string): id is ExtendedWidgetId {
  return (EXTENDED_WIDGET_IDS as readonly string[]).includes(id);
}

/** 1–5 only. Excludes 99 / not_shown / missing — same rule as other agreement charts. */
/** Importance answers (v4 FN items) read on the same 1 to 5 scale. "I do not understand" is not a score. */
const IMPORTANCE_SCORE: Record<string, number> = {
  not_important: 1,
  slightly: 2,
  moderately: 3,
  very: 4,
  essential: 5,
};

export function scaleScore(value: unknown): number | null {
  if (value === 99 || value === 'not_shown' || value == null) return null;
  if (typeof value === 'string' && Object.prototype.hasOwnProperty.call(IMPORTANCE_SCORE, value)) return IMPORTANCE_SCORE[value]!;
  const n = typeof value === 'number' ? value : Number(value);
  if (n === 1 || n === 2 || n === 3 || n === 4 || n === 5) return n;
  return null;
}

function isV4(record: SampleRecord): boolean {
  return Number(/(\d+)/.exec(record.instrumentVersion ?? '')?.[1] ?? 0) >= 4;
}

function pct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}

function mean(values: number[]): { average: number; n: number } {
  if (values.length === 0) return { average: 0, n: 0 };
  const sum = values.reduce((a, b) => a + b, 0);
  return { average: Math.round((sum / values.length) * 10) / 10, n: values.length };
}

export interface FeatureRanking {
  featureId: string;
  label: string;
  averageLikelihood: number;
  responseCount: number;
}

const FEATURE_DEFS: { featureId: FeatureRanking['featureId']; label: string }[] = [
  {
    featureId: 'F1',
    label: 'Online pre-registration for visitors and workers, with a temporary pass',
  },
  { featureId: 'F2', label: 'Online request for street or event closure permits' },
  { featureId: 'F3', label: 'Online tenant registration forms (homeowners)' },
  { featureId: 'F4', label: 'Online registration with a photo of a valid ID' },
  { featureId: 'F5', label: 'Online channel to send requests and track status' },
  {
    featureId: 'F6',
    label: 'Website with adjustable text, higher contrast, and screen reader support',
  },
  { featureId: 'FN13', label: 'Forms and notices read aloud' },
  { featureId: 'FN17', label: 'Usual approval waiting time' },
  { featureId: 'FN5', label: 'Construction permits and worker IDs' },
  { featureId: 'FN6', label: 'Amenity reservations and availability calendar' },
  { featureId: 'FN8', label: 'Announcement board and community calendar' },
  { featureId: 'FN9', label: 'Printable copies of forms' },
  { featureId: 'FN10', label: 'Computer check of forms and ID photos' },
  { featureId: 'FN11', label: 'Letting a representative use the website' },
  { featureId: 'FN12', label: 'Booking a time online for office steps' },
];

/** v4 importance question that replaced each v2/v3 likelihood item. */
const FEATURE_ALT: Record<string, string> = {
  F1: 'FN1',
  F2: 'FN7',
  F3: 'FN2',
  F4: 'FN3',
  F5: 'FN4',
};

export function rankFeatures(records: SampleRecord[]): FeatureRanking[] {
  const ranked = FEATURE_DEFS.map(({ featureId, label }) => {
    const scores = records
      .map((r) => {
        const answers = r.answers as Record<string, unknown> | undefined;
        const v4 = isV4(r);
        // FN13 was "easier to see and use" (same as F6) in v2 and became "read aloud" in v4.
        if (featureId === 'FN13' && !v4) return null;
        const alt = featureId === 'F6' && !v4 ? 'FN13' : (FEATURE_ALT[featureId] ?? featureId);
        return scaleScore(answers?.[featureId] ?? answers?.[alt]);
      })
      .filter((n): n is number => n != null);
    const { average, n } = mean(scores);
    return { featureId, label, averageLikelihood: average, responseCount: n };
  }).sort((a, b) => b.averageLikelihood - a.averageLikelihood);
  // A feature nobody answered (F2 in draft v2 responses) drops out. With no answers at all, keep the full list.
  const answered = ranked.filter((f) => f.responseCount > 0);
  return answered.length ? answered : ranked;
}


/** Smartphone / laptop / tablet + wifi/broadband or mobile data (not “no regular internet”). */
export function digitalFeasibility(records: SampleRecord[]): {
  pct: number;
  count: number;
  total: number;
} {
  const answered = records.filter((r) => Array.isArray(r.answers?.B1) && r.answers.B1.length > 0 && r.answers.B3);
  const capable = answered.filter((r) => {
    const b1 = r.answers?.B1 ?? [];
    const hasDevice =
      b1.includes('smartphone') || b1.includes('laptop_desktop') || b1.includes('tablet');
    const b3 = r.answers?.B3;
    const hasNet =
      b3 === 'wifi_broadband' ||
      b3 === 'prepaid_mobile' ||
      b3 === 'postpaid_mobile' ||
      b3 === 'both';
    return hasDevice && hasNet;
  });
  return {
    count: capable.length,
    total: answered.length,
    pct: pct(capable.length, answered.length),
  };
}

export function serviceQualityGauge(records: SampleRecord[]): {
  average: number;
  pctOfScale: number;
  /** Scored item cells (S1–S3) after excluding 99 / not_shown. */
  n: number;
  /** Distinct respondents with at least one valid S1–S3 score. */
  respondentN: number;
} {
  const scores: number[] = [];
  let respondentN = 0;
  for (const r of records) {
    let any = false;
    for (const key of ['S1', 'S2', 'S3'] as const) {
      const raw = scaleScore(r.answers?.[key]);
      // Higher must mean better service. S1 ("office hours make it hard") and S2 ("I have to visit")
      // measure a burden; v4 asks S1 as "how easy", which already reads the right way.
      const flip = key === 'S2' || (key === 'S1' && !isV4(r));
      const s = raw != null && flip ? 6 - raw : raw;
      if (s != null) {
        scores.push(s);
        any = true;
      }
    }
    if (any) respondentN += 1;
  }
  const { average, n } = mean(scores);
  return {
    average,
    n,
    respondentN,
    pctOfScale: n === 0 ? 0 : Math.round((average / 5) * 100),
  };
}

/**
 * P4 is now answered from ranges. Each range counts at its midpoint (the top range at its
 * lower bound), so the average is an estimate. Older responses stored a number of minutes and
 * are still read as-is. "Not sure" is left out.
 */
export const WAIT_RANGE_MINUTES: Record<string, number> = {
  under_5: 2.5,
  '5_10': 7.5,
  '11_15': 13,
  '16_30': 23,
  '31_60': 45,
  over_60: 60,
};

function waitMinutes(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : null;
  if (typeof value === 'string' && Object.prototype.hasOwnProperty.call(WAIT_RANGE_MINUTES, value)) {
    return WAIT_RANGE_MINUTES[value]!;
  }
  return null;
}

export function waitTimeStat(records: SampleRecord[]): {
  averageMinutes: number | null;
  answered: number;
  total: number;
} {
  const values = records
    .map((r) => waitMinutes(r.answers?.P4))
    .filter((v): v is number => v !== null);
  if (values.length === 0) {
    return { averageMinutes: null, answered: 0, total: records.length };
  }
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  return {
    averageMinutes: Math.round(avg * 10) / 10,
    answered: values.length,
    total: records.length,
  };
}

const C1_LABELS: Record<string, string> = {
  requested: 'Requested a closure',
  affected: 'Affected by a closure',
  both: 'Both',
  neither: 'Neither',
};

/** Responses that were asked the closure questions (v1 only). */
export function closureAnswerBase(records: SampleRecord[]): number {
  return records.filter((r) => Boolean(r.answers?.C1)).length;
}

/** Responses where the resident listed closure permits as a problem in open problem discovery (draft v2). */
export function closureProblemCount(records: SampleRecord[]): number {
  return records.filter((r) => (r.answers?.O1 as string[] | undefined)?.includes('street_event_closures')).length;
}

export function streetClosureC1(records: SampleRecord[]): CountBucket[] {
  const labels = ['requested', 'affected', 'both', 'neither'] as const;
  const total = closureAnswerBase(records);
  return labels.map((id) => {
    const count = records.filter((r) => r.answers?.C1 === id).length;
    return { label: C1_LABELS[id], count, pct: pct(count, total) };
  });
}

/** C2/C3 means excluding 99/not_shown; only non-neither C1 (survey skip path). */
export function streetClosureSatisfaction(records: SampleRecord[]): {
  noticeAvg: number;
  rerouteAvg: number;
  n: number;
} {
  const eligible = records.filter((r) => r.answers?.C1 && r.answers.C1 !== 'neither');
  const c2 = eligible
    .map((r) => scaleScore(r.answers?.C2))
    .filter((n): n is number => n != null);
  const c3 = eligible
    .map((r) => scaleScore(r.answers?.C3))
    .filter((n): n is number => n != null);
  return {
    noticeAvg: mean(c2).average,
    rerouteAvg: mean(c3).average,
    n: Math.max(c2.length, c3.length),
  };
}

const AC1_OPTIONS = [
  { id: 'difficulty_walking_climbing', label: 'Difficulty walking or climbing stairs' },
  { id: 'uses_wheelchair_or_aid', label: 'Uses a wheelchair or mobility aid' },
  { id: 'difficulty_seeing', label: 'Difficulty seeing' },
  { id: 'difficulty_hearing', label: 'Difficulty hearing' },
  { id: 'difficulty_reading_forms', label: 'Difficulty reading or understanding forms' },
  { id: 'other', label: 'Other' },
  { id: 'prefer_not_to_say', label: 'Prefer not to say' },
] as const;

export function accessibilityNeeds(records: SampleRecord[]): {
  buckets: CountBucket[];
  baseN: number;
} {
  const withAc1 = records.filter((r) => Array.isArray(r.answers?.AC1) && (r.answers?.AC1?.length ?? 0) > 0);
  const baseN = withAc1.length;
  const buckets = AC1_OPTIONS.map(({ id, label }) => {
    const count = withAc1.filter((r) => (r.answers?.AC1 ?? []).includes(id)).length;
    return { label, count, pct: pct(count, baseN) };
  });
  return { buckets, baseN };
}

export function openProblems(records: SampleRecord[]): CountBucket[] {
  const cats = [
    ...O1_CATEGORIES.map((c) => ({ id: c.id, label: c.label })),
    ...O1_V2_EXTRA_CATEGORIES.map((c) => ({ id: c.id, label: c.label })),
    { id: 'other', label: 'Other' },
    { id: 'none_of_these', label: 'None of these' },
  ];
  // v4 does not ask O1, so the share is of those who were asked.
  const total = records.filter((r) => (r.answers?.O1 ?? []).length > 0).length;
  return cats
    .map(({ id, label }) => {
      const count = records.filter((r) => (r.answers?.O1 ?? []).includes(id)).length;
      return { label, count, pct: pct(count, total) };
    })
    .filter((bucket) => bucket.count > 0 || !O1_V2_EXTRA_CATEGORIES.some((c) => c.label === bucket.label))
    .sort((a, b) => b.count - a.count);
}

const R3_LABELS: Record<string, string> = {
  deleted_after_verification: 'Deleted after verification',
  kept_while_resident: 'Kept while resident',
  no_preference: 'No preference',
  not_sure: 'Not sure',
};

export function registrationComfort(records: SampleRecord[]): {
  r1Avg: number;
  r2Avg: number;
  r1N: number;
  r2N: number;
} {
  const r1 = records
    .map((r) => scaleScore(r.answers?.R1))
    .filter((n): n is number => n != null);
  const r2 = records
    .map((r) => scaleScore(r.answers?.R2))
    .filter((n): n is number => n != null);
  return {
    r1Avg: mean(r1).average,
    r2Avg: mean(r2).average,
    r1N: r1.length,
    r2N: r2.length,
  };
}

export function registrationRetention(records: SampleRecord[]): CountBucket[] {
  const labels = [
    'deleted_after_verification',
    'kept_while_resident',
    'no_preference',
    'not_sure',
  ] as const;
  const total = records.filter((r) => labels.some((id) => r.answers?.R3 === id)).length;
  return labels.map((id) => {
    const count = records.filter((r) => r.answers?.R3 === id).length;
    return { label: R3_LABELS[id], count, pct: pct(count, total) };
  });
}

export function interviewOptIn(records: SampleRecord[]): { yes: number; total: number } {
  const yes = records.filter((r) => r.answers?.IV1 === 'yes').length;
  return { yes, total: records.length };
}

export function responseHealth(records: SampleRecord[]): {
  /** True only when at least one server-side partial exists in the set. */
  completionAvailable: boolean;
  completionPct: number | null;
  deviceBuckets: CountBucket[];
} {
  // Drafts are localStorage-only; SurveyFlow only writes status: 'complete'.
  // Do not invent a started-vs-submitted rate from missing server drafts.
  const hasPartial = records.some((r) => r.status === 'partial');
  const total = records.length;
  const completeCount = records.filter((r) => r.status === 'complete').length;
  const phone = records.filter((r) => (r.deviceClass ?? 'phone') === 'phone').length;
  const computer = records.filter((r) => r.deviceClass === 'computer').length;

  return {
    completionAvailable: hasPartial,
    completionPct: hasPartial ? pct(completeCount, total) : null,
    deviceBuckets: [
      { label: 'Phone', count: phone, pct: pct(phone, total) },
      { label: 'Computer', count: computer, pct: pct(computer, total) },
    ],
  };
}

export const EXTENDED_WIDGET_META = [
  {
    id: 'top-features',
    title: 'Top requested features',
    description: 'Average interest in each feature (1–5), highest first.',
    tag: 'Feature priority' as const,
    kind: 'hbar' as const,
  },
  {
    id: 'digital-feasibility',
    title: 'Digital feasibility',
    description: 'Share with smartphone (or better) plus working internet (B1 + B3).',
    tag: 'Digital access' as const,
    kind: 'stat' as const,
  },
  {
    id: 'service-quality',
    title: 'Current service quality',
    description: 'Average of S1–S3 (HOA service access), scored so higher means better.',
    tag: 'Service quality' as const,
    kind: 'gauge' as const,
  },
  {
    id: 'wait-time',
    title: 'Entrance wait time',
    description: 'Average reported gate wait (P4), with answer base N.',
    tag: 'Permits' as const,
    kind: 'stat' as const,
  },
  {
    id: 'street-closure',
    title: 'Street closure awareness and satisfaction',
    description: 'C1 breakdown plus C2/C3 satisfaction (99s excluded).',
    tag: 'Permits' as const,
    kind: 'composite' as const,
  },
  {
    id: 'accessibility-needs',
    title: 'Accessibility needs',
    description: 'AC1 multi-select among respondents who saw the accessibility items.',
    tag: 'Accessibility' as const,
    kind: 'hbar' as const,
  },
  {
    id: 'open-problems',
    title: 'Open problem discovery',
    description: 'O1 categories ranked — problems beyond the named survey topics.',
    tag: 'Open discovery' as const,
    kind: 'hbar' as const,
  },
  {
    id: 'registration-ai',
    title: 'Registration and AI comfort',
    description: 'R1/R2 comfort plus R3 retention preference — AI ID-validation scope.',
    tag: 'Privacy & AI' as const,
    kind: 'composite' as const,
  },
  {
    id: 'interview-recruitment',
    title: 'Interview recruitment',
    description: 'Count of IV1 = Yes, with shortcut to Interview Invites.',
    tag: 'Recruitment' as const,
    kind: 'stat' as const,
  },
  {
    id: 'response-health',
    title: 'Response health',
    description:
      'Device split; completion only when server-side partials exist.',
    tag: 'Response health' as const,
    kind: 'stat' as const,
  },
];
