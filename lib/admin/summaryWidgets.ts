import {
  DEFAULT_EXTENDED_WIDGETS,
  EXTENDED_WIDGET_IDS,
  EXTENDED_WIDGET_META,
} from '@/lib/admin/extendedWidgets';
import {
  RESPONSE_QUESTIONS,
  SUMMARY_FULL_IDS,
  SUMMARY_PIE_IDS,
} from '@/lib/admin/responseQuestions';

export const DEFAULT_SUMMARY_WIDGETS: string[] = [
  ...SUMMARY_PIE_IDS,
  // The by-resident average is pinned only by choice.
  ...SUMMARY_FULL_IDS.filter((id) => id !== 'comm-by-resident'),
  ...DEFAULT_EXTENDED_WIDGETS,
];

export type WidgetTag =
  | 'Resident profile'
  | 'Branch coverage'
  | 'Feature interest'
  | 'Feature priority'
  | 'Digital access'
  | 'Service quality'
  | 'Permits'
  | 'Accessibility'
  | 'Open discovery'
  | 'Privacy & AI'
  | 'Recruitment'
  | 'Response health';

export type WidgetKind = 'pie' | 'hbar' | 'stat' | 'gauge' | 'composite';

export interface SummaryWidgetMeta {
  id: string;
  title: string;
  description: string;
  tag: WidgetTag;
  kind: WidgetKind;
}

function tagFor(id: string): WidgetTag {
  if (id.startsWith('s2_') || id === 'comm-by-resident') return 'Feature interest';
  if (id === 'gated') return 'Branch coverage';
  return 'Resident profile';
}

function descriptionFor(id: string, title: string): string {
  if (id === 'gated') return 'Which gated survey branches respondents actually saw.';
  if (id === 'comm-by-resident') return 'Average likelihood of using four proposed features (v1), by resident type.';
  if (id.startsWith('s2_')) {
    return `Distribution of answers for ${title}`;
  }
  return 'Share of responses for each answer.';
}

const BASE_CATALOG: SummaryWidgetMeta[] = RESPONSE_QUESTIONS.map((q) => ({
  id: q.id,
  title: q.title,
  description: descriptionFor(q.id, q.title),
  tag: tagFor(q.id),
  kind: q.kind,
}));

export const SUMMARY_WIDGET_CATALOG: SummaryWidgetMeta[] = [
  ...BASE_CATALOG,
  ...EXTENDED_WIDGET_META,
];

const VALID_IDS = new Set<string>([
  ...RESPONSE_QUESTIONS.map((q) => q.id),
  ...EXTENDED_WIDGET_IDS,
]);

export function normalizeSummaryWidgets(
  raw: unknown,
  opts?: { allowEmpty?: boolean },
): string[] {
  if (raw === undefined || raw === null) return [...DEFAULT_SUMMARY_WIDGETS];
  if (!Array.isArray(raw)) return [...DEFAULT_SUMMARY_WIDGETS];
  const cleaned = raw.filter((id): id is string => typeof id === 'string' && VALID_IDS.has(id));
  if (cleaned.length === 0) {
    return opts?.allowEmpty ? [] : [...DEFAULT_SUMMARY_WIDGETS];
  }
  return cleaned;
}
