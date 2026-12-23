import {
  featureInterestByResident,
  type CountBucket,
} from '@/lib/admin/analytics';
import {
  LIKERT_LABELS,
  PHASE_OPTIONS,
  RESIDENT_OPTIONS,
  type SampleRecord,
  type SampleSection2,
} from '@/lib/admin/sampleResponses';
import { DEFAULT_INSTRUMENT } from '@/survey/defaultInstrument';
import {
  NOT_APPLICABLE,
  questionVisible,
  scaleLabelsOf,
  type Answers,
  type Instrument,
  type QuestionDef,
} from '@/survey/model';

export type ChartKind = 'pie' | 'hbar';

export interface ResponseQuestion {
  id: string;
  title: string;
  kind: ChartKind;
  /** For checkbox-style questions, denominator stays total respondents. */
  multiSelect?: boolean;
  /** Optional note under the chart (e.g. cross-filter explanation). */
  hint?: string;
  buckets: (records: SampleRecord[]) => CountBucket[];
}

function pct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}

function singleChoice(
  records: SampleRecord[],
  labels: readonly string[],
  pick: (r: SampleRecord) => string,
): CountBucket[] {
  const total = records.length;
  return labels.map((label) => {
    const count = records.filter((r) => pick(r) === label).length;
    return { label, count, pct: pct(count, total) };
  });
}

function multiFlag(
  records: SampleRecord[],
  defs: { label: string; pred: (r: SampleRecord) => boolean }[],
): CountBucket[] {
  const total = records.length;
  return defs.map(({ label, pred }) => {
    const count = records.filter(pred).length;
    return { label, count, pct: pct(count, total) };
  });
}

/** The survey item behind each legacy `s2_*` overview chart. */
const LEGACY_ITEM: Record<keyof SampleSection2, string> = {
  s2_adequacy: 'F1',
  s2_frequency: 'F2',
  s2_satisfaction: 'F3',
  s2_effectiveness: 'F4',
  s2_agreement: 'F7',
};

function legacyQuestion(key: keyof SampleSection2): QuestionDef | undefined {
  return DEFAULT_INSTRUMENT.questions.find((q) => q.code === LEGACY_ITEM[key]);
}

/**
 * Counts real answers only: a skipped or unasked item is left out rather than read as neutral.
 * Only v1 wording is counted, except F7, which later versions still ask.
 */
function likertBuckets(records: SampleRecord[], key: keyof SampleSection2): CountBucket[] {
  const code = LEGACY_ITEM[key];
  const question = legacyQuestion(key);
  const scale = scaleLabelsOf(question ?? {});
  const values: number[] = [];
  for (const r of records) {
    if (!r.answers) {
      const stored = r.section2[key];
      if (stored != null) values.push(stored);
      continue;
    }
    if (code !== 'F7' && (r.instrumentVersion || 'v1') !== 'v1') continue;
    const value = (r.answers as Answers)[code];
    if (typeof value === 'number' && value >= 1 && value <= 5) values.push(value);
  }
  return [1, 2, 3, 4, 5].map((n) => {
    const count = values.filter((v) => v === n).length;
    return { label: `${n} — ${scale[n]}`, count, pct: pct(count, values.length) };
  });
}

/**
 * Forms-style question catalog for Summary / Question views.
 */
export const RESPONSE_QUESTIONS: ResponseQuestion[] = [
  {
    id: 'phase',
    title: 'Camella Homes Lipa development phase',
    kind: 'pie',
    buckets: (records) => singleChoice(records, PHASE_OPTIONS, (r) => r.phase),
  },
  {
    id: 'resident',
    title: 'Resident type',
    kind: 'pie',
    buckets: (records) => singleChoice(records, RESIDENT_OPTIONS, (r) => r.resident),
  },
  {
    id: 'pwd',
    title: 'Does anyone in your household have a disability or mobility limitation?',
    kind: 'pie',
    hint: 'Question A4, about the whole household. Percentages are of those who answered.',
    buckets: (records) =>
      singleChoice(
        records.filter((r) => r.pwd !== 'Not answered'),
        ['Yes', 'No', 'Prefer not to say'],
        (r) => r.pwd,
      ),
  },
  {
    id: 'gated',
    title: 'Which gated branches were shown?',
    kind: 'hbar',
    multiSelect: true,
    buckets: (records) =>
      multiFlag(records, [
        { label: 'Homeowner', pred: (r) => r.homeowner },
        { label: 'Tenant / lessee', pred: (r) => r.tenant },
        { label: 'Accessibility', pred: (r) => r.accessibility },
        { label: 'Permits extended', pred: (r) => r.permitsExtended },
        { label: 'Device-dependent digital', pred: (r) => r.deviceDependent },
      ]),
  },
  {
    id: 'comm-by-resident',
    title: 'v1 interest in four online features, by resident type',
    kind: 'hbar',
    hint: 'Average of F1 to F4 (how likely to use each feature, 1 to 5) from survey v1 responses. A full bar is 5. The count is residents who answered.',
    buckets: (records) => featureInterestByResident(records),
  },
  ...LIKERT_LABELS.map(({ key, label }): ResponseQuestion => {
    const code = LEGACY_ITEM[key];
    return {
      id: key,
      title: `v1 ${code}: ${legacyQuestion(key)?.text ?? label}`,
      kind: 'hbar',
      hint:
        code === 'F7'
          ? 'Question F7. Counts only residents who answered it.'
          : `Question ${code} of survey v1. Counts only v1 responses that answered it.`,
      buckets: (records) => likertBuckets(records, key),
    };
  }),
];

export function chartTextForCopy(
  title: string,
  responseCount: number,
  buckets: CountBucket[],
): string {
  const lines = buckets.map((b) => `${b.label}: ${b.count} (${b.pct}%)`);
  return [`${title}`, `${responseCount} responses`, ...lines].join('\n');
}

export const SUMMARY_PIE_IDS = ['phase', 'resident', 'pwd'] as const;
export const SUMMARY_FULL_IDS = ['gated', 'comm-by-resident'] as const;
export const SUMMARY_LIKERT_IDS = LIKERT_LABELS.map((l) => l.key);

// ---- per-question summaries driven by the survey version itself --------------

/** Version a response was answered on; unstamped responses predate stamping (v1). */
export function versionOf(record: SampleRecord): string {
  return record.instrumentVersion || DEFAULT_INSTRUMENT.version;
}

export interface VersionedQuestion {
  question: QuestionDef;
  section: string;
}

/** The version's questions in the order respondents meet them. */
export function surveyQuestions(inst: Instrument): VersionedQuestion[] {
  return inst.steps.flatMap((step) =>
    inst.questions
      .filter((q) => q.stepId === step.id)
      .map((question) => ({
        question,
        section: (question.review ?? step.review)?.title ?? step.title,
      })),
  );
}

export interface QuestionSummary {
  /** Respondents this question was shown to. */
  shown: number;
  /** Of those, how many answered. Percentages are of this number. */
  answered: number;
  buckets: CountBucket[];
  /** Written answers (text, number and "Other" boxes). */
  texts: string[];
  /** Average of 1 to 5 scale answers, or of numbers. */
  mean: number | null;
}

/** Counts one question over the answers of respondents on one survey version. */
export function summarizeQuestion(q: QuestionDef, respondents: Answers[]): QuestionSummary {
  // Stored value -> label.
  const labels = new Map<string, string>();
  if (q.type === 'likert') {
    const scale = scaleLabelsOf(q);
    for (let n = 1; n <= 5; n += 1) labels.set(String(n), `${n} — ${scale[n]}`);
    if (q.allowNA) labels.set(NOT_APPLICABLE, q.naLabel || 'Not applicable');
  } else if (q.type === 'single' || q.type === 'multi') {
    for (const o of q.options ?? []) labels.set(String(o.id), o.label);
  } else if (q.type === 'nested_multi') {
    for (const c of q.categories ?? []) {
      labels.set(c.id, c.label);
      for (const item of c.items) labels.set(`${c.id}/${item}`, `${c.label}: ${item}`);
    }
    labels.set('none_of_these', 'None of these');
    labels.set('other', 'Other');
  }

  const counts = new Map<string, number>(Array.from(labels.keys(), (key) => [key, 0]));
  const texts: string[] = [];
  const numbers: number[] = [];
  let shown = 0;
  let answered = 0;

  const add = (key: string) => {
    if (!labels.has(key)) labels.set(key, `${key} (not a current choice)`);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  };

  for (const answers of respondents) {
    const value = answers[q.code];
    const list = Array.isArray(value) ? (value as unknown[]).map(String) : null;
    const visible = questionVisible(q, answers);
    // 99 and "not_shown" mark a skipped question; 99 typed into a number box is an answer.
    const skipCode = value === 'not_shown' || (value === 99 && !(q.type === 'number' && visible));
    const valid =
      value !== undefined && value !== null && value !== '' && !skipCode && list?.length !== 0;
    if (!valid && !visible) continue;
    shown += 1;
    if (!valid) continue;
    answered += 1;

    if (q.type === 'text' || q.type === 'number') {
      texts.push(String(value));
      if (typeof value === 'number') numbers.push(value);
    } else if (q.type === 'multi' || q.type === 'nested_multi') {
      for (const id of list ?? [String(value)]) {
        add(id);
        if (q.type !== 'nested_multi') continue;
        const details = answers[`${q.code}Details`] as Record<string, unknown> | undefined;
        const picks = details?.[id];
        if (Array.isArray(picks)) picks.forEach((pick) => add(`${id}/${String(pick)}`));
        const detailOther = details?.[`${id}_other`];
        if (typeof detailOther === 'string' && detailOther) texts.push(detailOther);
      }
      const other = answers[`${q.code}_other`];
      if (q.type === 'nested_multi' && typeof other === 'string' && other) texts.push(other);
    } else {
      add(String(value));
      if (q.type === 'likert' && typeof value === 'number') numbers.push(value);
    }
  }

  // Charts key their rows by label, so identical option wording is told apart.
  const used = new Set<string>();
  const buckets = Array.from(labels, ([key, label]) => {
    let unique = label;
    while (used.has(unique)) unique = `${unique} (${key})`;
    used.add(unique);
    const count = counts.get(key) ?? 0;
    return { label: unique, count, pct: pct(count, answered) };
  });

  const mean = numbers.length
    ? Math.round((numbers.reduce((a, b) => a + b, 0) / numbers.length) * 10) / 10
    : null;

  return { shown, answered, buckets, texts, mean };
}
