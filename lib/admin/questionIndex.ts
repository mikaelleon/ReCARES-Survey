import { RESPONSE_QUESTIONS, type ResponseQuestion } from '@/lib/admin/responseQuestions';
import { DEFAULT_INSTRUMENT } from '@/survey/defaultInstrument';
import { DRAFT_INSTRUMENT_V4 } from '@/survey/draftInstrumentV4';

/*
 * Kept apart from responseQuestions.ts: the sign-in code reaches that file, and the full
 * v4 question set must not ride along into every page.
 */

/**
 * Every question of the built-in surveys (latest wording first, then items only v1 asked),
 * so finding notes and review comments can point at any of them.
 */
const INSTRUMENT_ENTRIES: ResponseQuestion[] = (() => {
  const seen = new Set<string>();
  const out: ResponseQuestion[] = [];
  for (const inst of [DRAFT_INSTRUMENT_V4, DEFAULT_INSTRUMENT]) {
    for (const q of inst.questions) {
      if (seen.has(q.code)) continue;
      seen.add(q.code);
      out.push({ id: q.code, title: `${q.code} — ${q.text}`, kind: 'hbar', buckets: () => [] });
    }
  }
  return out;
})();

const ALL_ENTRIES = [...RESPONSE_QUESTIONS, ...INSTRUMENT_ENTRIES];
const BY_ID = new Map<string, ResponseQuestion>(ALL_ENTRIES.map((q) => [q.id, q]));

export function getQuestionById(id: string): ResponseQuestion | undefined {
  return BY_ID.get(id);
}

export function isKnownQuestionId(id: string): boolean {
  return BY_ID.has(id);
}

export const RESPONSE_QUESTION_OPTIONS: { id: string; title: string }[] = ALL_ENTRIES.map((q) => ({
  id: q.id,
  title: q.title,
}));
