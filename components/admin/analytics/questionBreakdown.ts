/**
 * Per-question results, driven by the instrument each response was answered on. Every chart
 * title and answer label is the wording that resident saw. Two survey versions share a card
 * only when the question is worded and scored identically, so scales are never mixed.
 */
import type { SampleRecord } from '@/lib/admin/sampleResponses';
import { evalCondition, isAnswered, scaleLabelsOf, type Instrument, type QuestionDef } from '@/survey/model';

export interface CountRow {
  label: string;
  count: number;
  /** Share of `base` for this card. */
  pct: number;
  /** nested_multi: sub-choices ticked inside this category (share of the same base). */
  items?: CountRow[];
}

export interface QuestionResult {
  key: string;
  code: string;
  versions: string[];
  section: string;
  text: string;
  /** Other wordings the same question showed to some residents. */
  alsoWorded: string[];
  type: QuestionDef['type'] | 'unknown';
  /** Residents who were shown the question. */
  asked: number;
  /** Residents who answered it (Not applicable included). */
  answered: number;
  /** Residents on these versions who were never shown it. */
  notShown: number;
  /** What percentages divide by: answered, or scored answers (1 to 5) for a scale. */
  base: number;
  rows: CountRow[];
  notApplicable: number;
  mean: number | null;
  /** Text questions: how many wrote something. The text itself is never charted. */
  written: number;
}

export function versionNumber(version: string): number {
  const m = /(\d+)/.exec(version);
  return m ? Number(m[1]) : 0;
}

export const recordVersion = (r: Pick<SampleRecord, 'instrumentVersion'>): string => r.instrumentVersion || 'v1';

const share = (count: number, base: number) => (base > 0 ? Math.round((count / base) * 100) : 0);

const signature = (q: QuestionDef) =>
  JSON.stringify([
    q.code,
    q.type,
    q.text,
    (q.options ?? []).map((o) => [o.id, o.label]),
    q.type === 'likert' ? [scaleLabelsOf(q), Boolean(q.allowNA), q.naLabel ?? ''] : null,
    q.categories ?? null,
  ]);

function sectionOf(inst: Instrument, q: QuestionDef): string {
  const step = inst.steps.find((s) => s.id === q.stepId);
  return q.review?.title ?? step?.review?.title ?? step?.title ?? 'Other questions';
}

/** The stored value when its shape fits the question, else undefined. */
function answerOf(q: QuestionDef, value: unknown): unknown {
  if (!isAnswered(value)) return undefined;
  switch (q.type) {
    case 'multi':
    case 'nested_multi':
      return Array.isArray(value) ? value : undefined;
    case 'likert': {
      if (value === 'not_applicable') return value;
      const n = Number(value);
      return n === 1 || n === 2 || n === 3 || n === 4 || n === 5 ? n : undefined;
    }
    case 'text':
      return typeof value === 'string' && value.trim() ? value : undefined;
    case 'number':
      return Number.isFinite(Number(value)) ? Number(value) : undefined;
    default:
      return typeof value === 'string' || typeof value === 'number' ? value : undefined;
  }
}

/** Stored ids that match no option are counted together, so totals still add up and nothing typed is printed. */
const UNLISTED = 'Answer not in this version';

function countChoices(values: unknown[][], options: Array<{ id: string; label: string }>, base: number): CountRow[] {
  const counts = new Map<string, number>(options.map((o) => [String(o.id), 0]));
  let unlisted = 0;
  for (const picks of values) {
    for (const pick of Array.from(new Set(picks.map(String)))) {
      if (counts.has(pick)) counts.set(pick, counts.get(pick)! + 1);
      else unlisted += 1;
    }
  }
  const rows = options.map((o) => {
    const count = counts.get(String(o.id)) ?? 0;
    return { label: o.label, count, pct: share(count, base) };
  });
  if (unlisted) rows.push({ label: UNLISTED, count: unlisted, pct: share(unlisted, base) });
  return rows;
}

interface Bucket {
  q: QuestionDef;
  versions: string[];
  section: string;
  asked: number;
  notShown: number;
  answers: Array<{ value: unknown; record: SampleRecord }>;
}

export function buildQuestionResults(records: SampleRecord[], instruments: Map<string, Instrument>): QuestionResult[] {
  const byVersion = new Map<string, SampleRecord[]>();
  for (const r of records) {
    const v = recordVersion(r);
    if (!byVersion.has(v)) byVersion.set(v, []);
    byVersion.get(v)!.push(r);
  }
  const versions = Array.from(byVersion.keys()).sort((a, b) => versionNumber(b) - versionNumber(a));

  const buckets = new Map<string, Bucket>();
  const orphans = new Map<string, { versions: Set<string>; values: unknown[] }>();

  for (const version of versions) {
    const inst = instruments.get(version);
    const rows = byVersion.get(version)!;
    const known = new Set<string>();
    for (const q of inst?.questions ?? []) {
      known.add(q.code);
      const key = signature(q);
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = { q, versions: [], section: sectionOf(inst!, q), asked: 0, notShown: 0, answers: [] };
        buckets.set(key, bucket);
      }
      bucket.versions.push(version);
      for (const record of rows) {
        const answers = (record.answers ?? {}) as Record<string, unknown>;
        const value = answerOf(q, answers[q.code]);
        if (value !== undefined) {
          bucket.asked += 1;
          bucket.answers.push({ value, record });
        } else if (evalCondition(q.showWhen, answers)) bucket.asked += 1;
        else bucket.notShown += 1;
      }
    }
    // Stored answers that no loaded wording explains (an older publish, or a version that cannot be read).
    for (const record of rows) {
      for (const [code, value] of Object.entries((record.answers ?? {}) as Record<string, unknown>)) {
        if (known.has(code) || /(Details|_other)$/.test(code) || !isAnswered(value)) continue;
        let orphan = orphans.get(code);
        if (!orphan) orphans.set(code, (orphan = { versions: new Set(), values: [] }));
        orphan.versions.add(version);
        orphan.values.push(value);
      }
    }
  }

  const results: QuestionResult[] = [];
  for (const [key, bucket] of Array.from(buckets)) {
    const { q, answers } = bucket;
    const answered = answers.length;
    const result: QuestionResult = {
      key,
      code: q.code,
      versions: bucket.versions,
      section: bucket.section,
      text: q.text,
      alsoWorded: (q.textVariants ?? []).map((v) => v.text),
      type: q.type,
      asked: bucket.asked,
      answered,
      notShown: bucket.notShown,
      base: answered,
      rows: [],
      notApplicable: 0,
      mean: null,
      written: 0,
    };
    if (q.type === 'single') {
      result.rows = countChoices(answers.map((a) => [a.value]), q.options ?? [], answered);
    } else if (q.type === 'multi') {
      result.rows = countChoices(answers.map((a) => a.value as unknown[]), q.options ?? [], answered);
    } else if (q.type === 'likert') {
      const scored = answers.map((a) => a.value).filter((v): v is number => typeof v === 'number');
      const labels = scaleLabelsOf(q);
      result.base = scored.length;
      result.notApplicable = answered - scored.length;
      result.mean = scored.length ? Math.round((scored.reduce((a, b) => a + b, 0) / scored.length) * 10) / 10 : null;
      result.rows = [1, 2, 3, 4, 5].map((n) => {
        const count = scored.filter((v) => v === n).length;
        return { label: `${n}. ${labels[n]}`, count, pct: share(count, scored.length) };
      });
    } else if (q.type === 'nested_multi') {
      const categories = q.categories ?? [];
      const options = [...categories.map((c) => ({ id: c.id, label: c.label })), ...(q.options ?? [])];
      result.rows = countChoices(answers.map((a) => a.value as unknown[]), options, answered);
      categories.forEach((category, index) => {
        const picks = answers.map((a) => {
          const details = (a.record.answers as Record<string, unknown>)[`${q.code}Details`] as
            | Record<string, unknown>
            | undefined;
          const list = (a.value as unknown[]).includes(category.id) ? details?.[category.id] : undefined;
          return Array.isArray(list) ? list : [];
        });
        result.rows[index]!.items = countChoices(
          picks,
          category.items.map((item) => ({ id: item, label: item })),
          answered,
        ).filter((row) => row.count > 0);
      });
    } else if (q.type === 'number') {
      const values = answers.map((a) => a.value as number);
      result.mean = values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : null;
    } else {
      result.written = answered;
    }
    results.push(result);
  }

  for (const [code, orphan] of Array.from(orphans)) {
    // Only short id-like values are listed; anything that could be typed text is just counted.
    const flat = orphan.values.map((v) => (Array.isArray(v) ? v : [v]));
    const idLike = flat.every((list) => list.every((v) => /^[A-Za-z0-9_+-]{1,32}$/.test(String(v))));
    const ids = idLike ? Array.from(new Set(flat.flat().map(String))).sort() : [];
    const answered = orphan.values.length;
    results.push({
      key: `orphan:${code}`,
      code,
      versions: Array.from(orphan.versions),
      section: 'Answers without survey wording',
      text: `Question ${code} (wording not available)`,
      alsoWorded: [],
      type: 'unknown',
      asked: answered,
      answered,
      notShown: 0,
      base: answered,
      rows: countChoices(flat, ids.map((id) => ({ id, label: id })), answered).filter((r) => idLike && r.count > 0),
      notApplicable: 0,
      mean: null,
      written: idLike ? 0 : answered,
    });
  }
  return results;
}
