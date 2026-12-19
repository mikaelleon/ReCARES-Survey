/**
 * Built-in draft v4: the shortened, screener-driven survey.
 *
 * The data lives in survey/instrumentV4.json. That file is generated, not hand-written:
 *   NO_GATES=1 EMIT_V4=1 node scripts/build-survey-preview.cjs
 * The generator starts from DRAFT_INSTRUMENT_V2, then applies dev-preview/layout/trim.json
 * (removed questions, rewords, rule changes), the direct-question rewrites in
 * dev-preview/rewrites and the 20-page layout in dev-preview/layout/layout.json.
 * Edit those inputs and regenerate; do not edit the JSON by hand.
 */
import type { Instrument } from './model';
import data from './instrumentV4.json';
import reverse from './reverseCodedV4.json';

export const DRAFT_INSTRUMENT_V4: Instrument = data as unknown as Instrument;
export const DRAFT_VERSION_V4 = 'v4';

/** Likert items where a higher number is the less favorable answer under the v4 wording. Flip before combining scores. */
export const REVERSE_CODED_V4: readonly string[] = reverse as string[];
