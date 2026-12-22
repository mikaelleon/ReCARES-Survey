/*
 * Rebuilds the survey documentation from the v4 instrument.
 *
 * Reads:   survey/instrumentV4.json, survey/model.ts (helpers), survey/objectives.ts,
 *          survey/reverseCodedV4.json, docs/survey-docs-prose.json (hand-written prose)
 * Writes:  docs/survey-logic-and-question-guide.md
 *          docs/survey-questions-and-interpretations.md
 *          docs/survey-logic-flowchart.html
 *
 * Mechanical parts (counts, tables, per-question blocks, routing cards) come from the data.
 * Hand-written prose (category intros, screener text, per-answer sentences, tails) lives in
 * docs/survey-docs-prose.json. Edit that file for wording, this script for structure.
 *
 * No servers, no network, no Firestore. Run: node scripts/build-survey-docs.cjs
 */
const ts = require('typescript');
const fs = require('fs');
const path = require('path');
const Module = require('module');

const root = path.resolve(__dirname, '..');
const resolveOrig = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (request.startsWith('@/')) {
    const base = path.join(root, request.slice(2));
    for (const ext of ['.ts', '.tsx', '/index.ts']) if (fs.existsSync(base + ext)) return base + ext;
  }
  return resolveOrig.call(this, request, ...rest);
};
require.extensions['.ts'] = (mod, file) => {
  const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: 'commonjs', target: 'es2020', esModuleInterop: true },
  });
  mod._compile(out.outputText, file);
};

const M = require(path.join(root, 'survey/model.ts'));
const { PROJECT_OBJECTIVES } = require(path.join(root, 'survey/objectives.ts'));
const inst = JSON.parse(fs.readFileSync(path.join(root, 'survey/instrumentV4.json'), 'utf8'));
const prose = JSON.parse(fs.readFileSync(path.join(root, 'docs/survey-docs-prose.json'), 'utf8'));
let REVERSE = [];
try { REVERSE = JSON.parse(fs.readFileSync(path.join(root, 'survey/reverseCodedV4.json'), 'utf8')); } catch (e) { /* optional */ }

const Q = inst.questions;
const STEPS = inst.steps;
const byCode = new Map(Q.map((q) => [q.code, q]));
const idx = new Map(Q.map((q, i) => [q.code, i]));
const prefixOf = (c) => c.match(/^[A-Z]+/)[0];
const SCREENERS = ['A1', 'A13', 'A10', 'A11', 'A4'];
const stepNo = new Map(STEPS.map((s, i) => [s.id, i + 1]));
const stepOf = new Map(STEPS.map((s) => [s.id, s]));

// ---- categories (code prefix, in order of first appearance) --------------------------------
const catOrder = [];
const catQs = {};
for (const q of Q) {
  const p = prefixOf(q.code);
  if (!catQs[p]) { catQs[p] = []; catOrder.push(p); }
  catQs[p].push(q);
}
for (const p of catOrder) if (!prose.categories[p]) throw new Error('No prose for category ' + p);

function slug(h) {
  return h.toLowerCase().replace(/[^a-z0-9 _-]/g, '').trim().replace(/ /g, '-');
}
const catTitle = (p) => prose.categories[p].title;
const catLink = (p) => `[${catTitle(p)}](#${slug(catTitle(p))})`;
function tokens(s, extra = {}) {
  return s
    .replace(/\[\[cat:([A-Z]+)\]\]/g, (_, p) => (prose.categories[p] ? catLink(p) : p))
    .replace(/\{(\w+)\}/g, (m, k) => (k in extra ? String(extra[k]) : m));
}

// ---- rule helpers --------------------------------------------------------------------------
function allRefs(q) {
  const s = new Set();
  M.conditionRefs(q.showWhen, s);
  (q.options || []).forEach((o) => M.conditionRefs(o.showWhen, s));
  (q.hints || []).forEach((h) => M.conditionRefs(h.when, s));
  (q.textVariants || []).forEach((h) => M.conditionRefs(h.when, s));
  if (q.attachForm) M.conditionRefs(q.attachForm.when, s);
  return s;
}
const dependents = {};
for (const q of Q) for (const r of allRefs(q)) if (r !== q.code) (dependents[r] = dependents[r] || []).push(q.code);

/** Compress runs of three or more questions that are consecutive in the survey order. */
function compress(codes) {
  const set = new Set(codes);
  const list = [...set].filter((c) => idx.has(c)).sort((a, b) => idx.get(a) - idx.get(b));
  const out = [];
  let i = 0;
  while (i < list.length) {
    let j = i;
    while (j + 1 < list.length && idx.get(list[j + 1]) === idx.get(list[j]) + 1 && prefixOf(list[j + 1]) === prefixOf(list[i])) j++;
    if (j - i >= 2) out.push(`${list[i]} to ${list[j]}`);
    else for (let k = i; k <= j; k++) out.push(list[k]);
    i = j + 1;
  }
  return out;
}
const list = (codes, max = 9999) => {
  const c = compress(codes);
  return c.length > max ? c.slice(0, max).join(', ') + ` and ${c.length - max} more` : c.join(', ');
};

function visibleSet(a) {
  const s = new Set();
  for (const st of STEPS) for (const q of M.visibleQuestions(inst, st.id, a)) s.add(q.code);
  return s;
}
const TOTAL = Q.length;

const PERSONAS = [
  { key: 'o1', label: 'Owner living in the unit (A1 = 1), handles HOA matters (A10 = I do), uses a channel', a: { A1: 1, A10: 'i_do', A11: 'walk_in', A13: 'no' } },
  { key: 'o2', label: 'Owner who rents out the unit (A13 = yes)', a: { A1: 1, A10: 'i_do', A11: 'walk_in', A13: 'yes' } },
  { key: 'o3', label: 'Owner who handles HOA matters but has done no transaction (A11 = no transaction)', a: { A1: 1, A10: 'i_do', A11: 'no_transaction_yet', A13: 'no' } },
  { key: 'o4', label: 'Owner whose household member handles HOA matters (A10 = another member)', a: { A1: 1, A10: 'household_member', A13: 'no' } },
  { key: 'o5', label: 'Owner with a disability in the household (A4 = yes)', a: { A1: 1, A10: 'i_do', A11: 'walk_in', A13: 'no', A4: 'yes' } },
  { key: 'h1', label: 'Household member of an owner (A1 = 4) who handles HOA matters', a: { A1: 4, A10: 'i_do', A11: 'walk_in' } },
  { key: 'h2', label: 'Household member of an owner (A1 = 4) when someone else handles HOA matters', a: { A1: 4, A10: 'household_member' } },
  { key: 't1', label: 'Tenant (A1 = 5) who handles HOA matters', a: { A1: 5, A10: 'i_do', A11: 'walk_in' } },
  { key: 't2', label: 'Tenant (A1 = 5) whose landlord handles HOA matters (A10 = owner or landlord)', a: { A1: 5, A10: 'owner_or_landlord' } },
  { key: 't3', label: 'Household member of a tenant (A1 = 6) who handles HOA matters', a: { A1: 6, A10: 'i_do', A11: 'walk_in' } },
  { key: 't4', label: 'Household member of a tenant (A1 = 6) when someone else handles HOA matters', a: { A1: 6, A10: 'household_member' } },
  { key: 'n0', label: 'Nothing answered yet', a: {} },
];
for (const p of PERSONAS) {
  p.vis = visibleSet(p.a);
  p.n = p.vis.size;
  p.cats = {};
  for (const c of catOrder) p.cats[c] = catQs[c].filter((q) => p.vis.has(q.code)).length;
}
const persona = (k) => PERSONAS.find((p) => p.key === k);
const typeSets = ['H', 'T', 'TO', 'OM'];

// ---- text pieces ---------------------------------------------------------------------------
const TYPE_LABEL = { single: 'Single choice', multi: 'Multiple choice', likert: '5-point scale', text: 'Short text', number: 'Number', nested_multi: 'Multiple choice with sub-choices' };
const objLabel = (id) => (PROJECT_OBJECTIVES.find((o) => o.id === id) || { label: id }).label;
const objectiveText = (q) => (q.objective || []).map((id) => `${id} (${objLabel(id)})`).join('; ');
const shownTo = (q) => (q.showWhen ? `Condition: ${M.describeConditionPlain(q.showWhen, inst)}` : 'Everyone, no rule of its own');
const pageOf = (q) => `${stepNo.get(q.stepId)}. ${stepOf.get(q.stepId).title}`;
const isReverse = (q) => REVERSE.includes(q.code);
const baseCode = (c) => c.replace(/_[a-z]$/, '');

function purposeOf(q) {
  const raw = prose.interp[q.code] || prose.interp[baseCode(q.code)];
  return (raw ? raw.replace(/\s*\(reverse\)\s*$/, "") : null) ||
    `Counted per answer. Serves ${q.objective && q.objective[0] ? objLabel(q.objective[0]).toLowerCase() : 'the project objectives'}.`;
}
function effectOf(q) {
  const d = dependents[q.code] || [];
  if (d.length) return `The answer decides whether these questions or answers are shown: ${list(d, 8)}.`;
  const t = catTitle(prefixOf(q.code));
  if (q.type === 'likert') return `Scored with the other ${t} items on the 1 to 5 scale and compared by resident type.${isReverse(q) ? ' Reverse-coded: flip before combining.' : ''}`;
  if (q.type === 'text') return `Coded into themes and quoted in the ${t} findings.`;
  return `Counted per answer and compared by resident type in the ${t} findings.`;
}
function answerLines(q) {
  const out = [];
  if (q.type === 'single' || q.type === 'multi') {
    const meaning = prose.answers[q.code] || {};
    for (const o of q.options || []) {
      let s = meaning[o.id] || prose.genericAnswers[o.id] || `Records the answer "${o.label}".`;
      if (o.showWhen) s += ` Offered only when ${M.describeConditionPlain(o.showWhen, inst)}.`;
      out.push({ id: o.id, label: o.label, text: s });
    }
    if (q.type === 'multi' && q.exclusiveId) for (const id of [q.exclusiveId, ...(q.alsoExclusiveIds || [])]) out.push({ note: `Choosing "${(q.options.find((o) => o.id === id) || {}).label || id}" clears every other choice.` });
    if (q.maxSelect) out.push({ note: `At most ${q.maxSelect} choices.` });
  } else if (q.type === 'likert') {
    const labels = M.scaleLabelsOf(q);
    for (let i = 1; i <= 5; i++) {
      const pos = i === 1 ? "lowest" : i === 5 ? "highest" : i === 3 ? "middle" : "between";
      out.push({ id: String(i), label: labels[i], text: `Position ${i} of 5 on this question's own scale (${pos}).` });
    }
    out.push({ note: 'Follow-up rules read positions 1 to 3 as the low side.' });
    if (q.allowNA) out.push({ id: 'not_applicable', label: q.naLabel || 'Not applicable', text: 'Does not apply to the respondent. Left out of scores and never counts as a signal.' });
  } else if (q.type === 'nested_multi') {
    for (const c of q.categories || []) out.push({ id: c.id, label: c.label, text: `Opens ${c.items.length} specific problems to pick from.` });
    out.push({ note: 'Plus "Other" and "None of these" choices.' });
  } else if (q.type === 'text') {
    out.push({ id: 'text', label: 'Written answer', text: `Free text${q.maxLength ? `, up to ${q.maxLength} characters` : ''}. Coded into themes.` });
  } else {
    out.push({ id: 'number', label: 'Number', text: 'A typed number.' });
  }
  return out;
}
const answersSummary = (q) => {
  if (q.type === 'likert') {
    const l = M.scaleLabelsOf(q);
    return [1, 2, 3, 4, 5].map((i) => `${i} ${l[i]}`).join(' · ') + (q.allowNA ? ` · ${q.naLabel || 'Not applicable'}` : '');
  }
  if (q.options) return q.options.map((o) => o.label).join('; ');
  if (q.type === 'nested_multi') return (q.categories || []).map((c) => c.label).join('; ');
  return TYPE_LABEL[q.type];
};

// ---- shared blocks -------------------------------------------------------------------------
const OBJECTIVE_TABLE = () => {
  const used = {};
  for (const q of Q) (q.objective || []).forEach((id) => (used[id] = (used[id] || 0) + 1));
  const rows = PROJECT_OBJECTIVES.map((o) => `| ${o.id} | ${o.label} | ${o.paperRef} | ${used[o.id] || 0} |`);
  return ['| Code | Objective | Paper reference | Questions |', '|---|---|---|---|', ...rows].join('\n');
};
const WHY_LIST = () => catOrder.map((p) => `- **${p}**: ${prose.categories[p].why}`).join('\n');
const REMOVED = () => prose.removedGuide.map((s) => `- ${s}`).join('\n');
const pageSizes = () => {
  const rows = STEPS.map((s, i) => {
    const qs = Q.filter((q) => q.stepId === s.id);
    const cats = [...new Set(qs.map((q) => prefixOf(q.code)))];
    return { no: i + 1, title: s.title, n: qs.length, cats };
  });
  return rows;
};

function generalGating() {
  const gen = ['o3', 'o4', 'h2', 't2', 't4'].map(persona);
  const hand = ['o1', 'h1', 't1', 't3'].map(persona);
  const hidden = new Set();
  for (const q of Q) {
    const handlerSees = hand.some((p) => p.vis.has(q.code));
    const generalSeesAll = gen.every((p) => p.vis.has(q.code));
    if (handlerSees && !generalSeesAll) hidden.add(q.code);
  }
  const wholeCats = ['S', 'R', 'H', 'T'];
  const exp = [...hidden].filter((c) => !wholeCats.includes(prefixOf(c)) && !SCREENERS.includes(c));
  const wholeQs = Q.filter((q) => wholeCats.includes(prefixOf(q.code)));
  const kept = Q.filter((q) => !hidden.has(q.code) && !SCREENERS.includes(q.code)).map((q) => q.code);
  return { exp, wholeCats, keptCats: [...new Set(kept.map(prefixOf))], wholeQs, hiddenCount: hidden.size };
}
const GG = generalGating();

function generalGatingSection(level) {
  const h = '#'.repeat(level);
  const o1 = persona('o1').n, o3 = persona('o3').n, o4 = persona('o4').n, h2 = persona('h2').n, t1 = persona('t1').n, t2 = persona('t2').n, t4 = persona('t4').n;
  return [
    `${h} General resident gating`,
    '',
    'Two screeners decide who is a general resident. **A10** ("Who usually handles HOA transactions for your household?") is asked of everyone. A resident whose answer is another household member, a caregiver or representative, or the owner or landlord (tenants only) is a general resident. **A11** (main channel) is asked only of handlers, and "I have not done any HOA transaction" also makes a general resident. A10 replaces the old A14.',
    '',
    '| Group | Questions | Rule |',
    '|---|---|---|',
    `| Whole categories hidden | ${GG.wholeCats.map((p) => catTitle(p)).join(', ')} | Hidden if A10 is household_member, caregiver_or_rep or owner_or_landlord, or A11 = no transaction |`,
    `| Experience items hidden | ${list(GG.exp)} | Same rule |`,
    `| Kept for everyone | Categories ${GG.keptCats.join(', ')} (except the experience items listed above) | Awareness, interest, and preference questions that do not need past HOA use |`,
    '| Handlers (A10 = I do or It varies) with a channel in A11 | Everything above | Treated like any resident with transaction experience |',
    '',
    `Effect (measured by running the rules): an owner who handles HOA matters sees ${o1} questions. An owner with no transaction sees ${o3}, an owner whose household member handles it sees ${o4}, a household member of an owner who leaves it to someone else sees ${h2}. A tenant who handles it sees ${t1}, a tenant whose landlord handles it sees ${t2}, and a tenant household member who leaves it to someone else sees ${t4}. Hidden questions are stored as \`not_shown\`.`,
    '',
    'Analysis note: report general residents as their own group. Do not mix their awareness and interest answers with transaction-experience results.',
  ].join('\n');
}

function gatingSummary(level) {
  const h = '#'.repeat(level);
  const noRule = Q.filter((q) => !q.showWhen && !SCREENERS.includes(q.code)).map((q) => q.code);
  const lines = [`${h} Gating summary`, ''];
  lines.push(`- Default for everyone (no rule of their own): ${list(noRule)}.`);
  for (const s of SCREENERS) {
    const d = (dependents[s] || []).filter((c) => !SCREENERS.includes(c) || c === 'A10' || c === 'A11');
    if (d.length) lines.push(`- Gated by ${s}: ${list(d)}.`);
  }
  const follow = {};
  for (const q of Q) {
    const r = [...allRefs(q)].filter((c) => !SCREENERS.includes(c) && c !== q.code);
    if (q.showWhen) for (const c of r) (follow[c] = follow[c] || []).push(q.code);
  }
  const f = Object.keys(follow).sort((a, b) => idx.get(a) - idx.get(b));
  lines.push(`- Gated by earlier answers (follow-ups): ${f.map((c) => `${list(follow[c], 6)} (${c})`).join('; ')}.`);
  return lines.join('\n');
}

function tailCommon(level) {
  const h = '#'.repeat(level);
  const lines = [];
  lines.push(`${h} Items removed in v4`, '', REMOVED(), '');
  lines.push(`${h} Group comparisons planned in the synthesis`, '', '| Comparison | Items | How |', '| --- | --- | --- |');
  prose.groupComparisons.forEach((r) => lines.push(`| ${r.join(' | ')} |`));
  lines.push('', `${h} What the results will decide`, '');
  prose.resultsDecide.forEach((s) => lines.push(`- ${s}`));
  lines.push('', `${h} Deciding whether a feature is necessary and well received`, '',
    'A feature is judged on four measures, not on interest alone.', '',
    '| Measure | Source | How to compute |', '| --- | --- | --- |',
    '| Need | FN1 to FN13 | Percent answering Very important or Essential, excluding "I do not understand this feature" |',
    '| Interest | F8 (want first), F7 (overall help), and the matching item where one exists | Percent who pick the feature in F8, among those shown it |',
    '| Reach | The problem items for that feature (see evidence map) | Percent who reported the problem the feature solves, among those it applies to |',
    '| Concern | FN14, FN15, F9, and the privacy or trust items (R, AM9, AM14, AV4) | Percent who would not use it or who report a barrier, plus coded themes |', '',
    'Suggested thresholds (agree these with the adviser before data collection and write them into Chapter 3, so they are not chosen after seeing the results): high is 60 percent or more, middle is 40 to 59 percent, low is below 40 percent. These are suggestions and are not validated.', '',
    '| Need | Interest | Verdict | Action |', '| --- | --- | --- | --- |',
    '| High | High | Necessary and well received | Build in the first release |',
    '| High | Low or middle | Needed, but something blocks use | Keep. Check F9, DF2, AV4, and R items for the barrier. Add support or an office-assisted option |',
    '| Low or middle | High | Wanted, not necessary | Build after the core features, and only if the effort is small |',
    '| Low | Low | Not supported by the data | Drop or list as future work |', '',
    'Additional rules:', '',
    '1. Reach counts. A feature with high need and high interest but very low reach is a targeted feature, not a core one. State this plainly.',
    '2. Report every feature for the whole sample and for these groups: households with a disability or mobility limitation (A4), tenants, absentee or OFW owners, general residents, and amenity users.',
    '3. A feature that misses the overall thresholds but scores high in a target group stays as a targeted feature. This matters most for the accessibility group, because accessibility is the main objective. Report the group size next to every percentage, and describe small groups in words without applying the thresholds. Agree a minimum group size with the adviser (for example, under 10 respondents is descriptive only).',
    '4. Treat stated interest as an upper bound. Rank features by need and reach first, and use interest to confirm.',
    '5. A feature the HOA office will not maintain is not necessary, however popular. Confirm with the HOA that staff will post announcements and record amenity payments before a feature enters the final list.',
    '6. Use the answers to "I do not understand this feature" to fix cards before judging the feature.',
    '7. Do not lock the feature list in Objective 2 until this analysis is done. Chapter 1 should say the list rests on the survey results.', '',
    `${level === 2 ? '###' : '####'} Feature groups and evidence map`, '',
    '| Feature group | Need | Interest | Reach (problem items) | Concern (barrier items) |', '| --- | --- | --- | --- | --- |');
  prose.featureMap.forEach((r) => lines.push(`| ${r.join(' | ')} |`));
  lines.push('', 'Verdict sheet (fill in after data collection):', '',
    '| Feature group | Need % | Interest % | Reach % | Concern % | Target group results (with n) | Verdict | Release |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |', '| (one row per feature group above) |  |  |  |  |  |  |  |', '');
  lines.push(`${h} Page sizes`, '', 'Counts are the number of question rows on each page before any rule hides them. Run a timed pilot with 5 to 8 residents before launch, and cut if the median total time is too long.', '',
    '| Page | Title | Questions | Categories |', '| --- | --- | --- | --- |');
  pageSizes().forEach((p) => lines.push(`| ${p.no} | ${p.title} | ${p.n} | ${p.cats.join(', ')} |`));
  lines.push('', gatingSummary(level), '', generalGatingSection(level), '');
  lines.push(`${h} Open points to confirm before launch`, '');
  prose.openPoints.forEach((s, i) => lines.push(`${i + 1}. ${s}`));
  return lines.join('\n');
}

// =============================================================================================
// GUIDE
// =============================================================================================
function buildGuide() {
  const L = [];
  const screenerQs = SCREENERS.map((c) => byCode.get(c)).sort((a, b) => idx.get(a.code) - idx.get(b.code));
  const scrNo = new Map(screenerQs.map((q, i) => [q.code, i + 1]));
  L.push('# ReCARES Resident Survey: Screening Logic and Question Guide', '');
  L.push(`This guide shows how the screening questions decide which questions and categories each resident sees, then lists every question with its objective, purpose, how its answers affect the project, and what each answer means. It is generated by \`scripts/build-survey-docs.cjs\` from the v4 instrument (\`survey/instrumentV4.json\`), with hand-written wording in \`docs/survey-docs-prose.json\` and the interpretations in \`docs/survey-questions-and-interpretations.md\`. Totals: ${TOTAL} questions, ${catOrder.length} categories, ${STEPS.length} pages.`, '');
  L.push('Numbering: screening questions are numbered in the order residents see them. Other questions are numbered within their category, and the code in brackets (for example A3 or CC1) is the code used in the data and the code. Every question carries an objective code. The codes are explained in `docs/survey-questions-and-interpretations.md` under "Objective codes".', '');
  L.push('## Contents', '');
  L.push('- [How the survey logic works](#how-the-survey-logic-works)', '- [Survey order](#survey-order)', '- [Screening questions](#screening-questions)');
  catOrder.forEach((p) => L.push(`- [${catTitle(p)}](#${slug(catTitle(p))})`));
  L.push('- [Reference: scales, decisions, and gating](#reference-scales-decisions-and-gating)', '');
  L.push('## How the survey logic works', '', prose.logicIntro, '', '```mermaid', prose.mermaid, '```', '');
  L.push('### Who sees what', '', 'Counts come from running the v4 instrument with only the screening answers shown (no other answers). Follow-up questions that need other answers add a few more.', '');
  L.push('| Respondent | Type-specific sets shown | Sets hidden entirely | Questions shown |', '|---|---|---|---|');
  for (const p of PERSONAS) {
    if (p.key === 'n0') continue;
    const shown = typeSets.filter((c) => p.cats[c] > 0).map((c) => catLink(c)).join(', ') || 'none';
    const hid = catOrder.filter((c) => p.cats[c] === 0).map((c) => catLink(c)).join(', ') || 'none';
    L.push(`| ${p.label} | ${shown} | ${hid} | ${p.n} of ${TOTAL} |`);
  }
  L.push(`| Nothing answered yet | Rules for unanswered questions apply | none | ${persona('n0').n} of ${TOTAL} |`, '');
  L.push(`Turning the rules off shows all ${TOTAL} questions on ${STEPS.length} pages. A4 = yes adds ${(dependents.A4 || []).length} questions (${list(dependents.A4 || [])}).`, '');
  L.push('## Survey order', '', 'The pages follow the adviser and the Harvard tips: who you are, how things are done now, the problems, what the system should include, then sensitive items last.', '');
  pageSizes().forEach((p) => L.push(`${p.no}. ${STEPS[p.no - 1].title} (${p.n} ${p.n === 1 ? 'question' : 'questions'}; ${p.cats.join(', ')})`));
  const solo = pageSizes().filter((p) => p.n <= 3).map((p) => `Page ${p.no} holds only ${list(Q.filter((q) => q.stepId === STEPS[p.no - 1].id).map((q) => q.code))}`);
  L.push('', solo.join('. ') + (solo.length ? '.' : ''), '');
  L.push('## Screening questions', '');
  for (const sp of prose.screeners) {
    const q = byCode.get(sp.code);
    const reach = (dependents[q.code] || []).length;
    L.push(`### Screening Question #${scrNo.get(q.code)}: ${q.text} (${q.code})`, '');
    L.push(`_${tokens(sp.purpose, { reach })}_`, '');
    sp.ifs.forEach((s) => L.push(`- ${tokens(s)}`));
    L.push('');
    L.push(`> Objective: ${objectiveText(q)}`, `> Purpose: ${purposeOf(q)}`, `> Effect on the project: ${effectOf(q)}`, '');
    answerLines(q).forEach((a) => L.push(a.note ? `- ${a.note}` : `- ${a.label}: ${a.text}`));
    L.push('', `_${TYPE_LABEL[q.type]} · Page ${pageOf(q)} · Shown to: ${shownTo(q)}_`, '');
  }
  for (const p of catOrder) {
    const t = catTitle(p);
    const pages = [...new Set(catQs[p].map((q) => stepNo.get(q.stepId)))];
    L.push(`## ${t}`, '', `__${prose.categories[p].intro} Page${pages.length > 1 ? 's' : ''} ${pages.join(' and ')}.__`, '');
    const qs = catQs[p].filter((q) => !SCREENERS.includes(q.code));
    qs.forEach((q, i) => {
      L.push(`### ${t} - Question #${i + 1} (${q.code})`, '', `**${q.text}**`, '');
      if (q.subtitle) L.push(`_${q.subtitle}_`, '');
      L.push(`> Objective: ${objectiveText(q)}`, `> Purpose: ${purposeOf(q)}`, `> Effect on the project: ${effectOf(q)}`, '');
      answerLines(q).forEach((a) => L.push(a.note ? `- ${a.note}` : `- ${a.label}: ${a.text}`));
      L.push('', `_${TYPE_LABEL[q.type]}${isReverse(q) ? ' (reverse-coded)' : ''} · Page ${pageOf(q)} · Shown to: ${shownTo(q)}_`, '');
    });
    if (!qs.length) L.push('Every question in this category is a screening question, described under "Screening questions".', '');
  }
  L.push('## Reference: scales, decisions, and gating', '');
  L.push('- Hidden questions are stored as `not_shown`. "Prefer not to say" is an answer, not a blank.');
  L.push('- Scale questions (' + Q.filter((q) => q.type === 'likert').length + ' of ' + TOTAL + ') use direct questions with their own five labels, low to high, instead of agree and disagree. Follow-up rules read the position (1 to 5), not the label. The N/A choice, where offered, is left out of scores and never counts as a signal.');
  L.push(`- Reverse-coded items (flip before combining): ${REVERSE.join(', ') || 'none'}.`, '');
  L.push('### Objective codes', '', 'Every question carries an objective code (see `survey/objectives.ts`). Codes follow section 1.3 of the paper. O-ROUTE is a survey-only code for questions that route respondents or define comparison groups.', '', OBJECTIVE_TABLE(), '');
  L.push('Why residents need each category (answers the adviser\'s "why do residents need this?"):', '', WHY_LIST(), '', '---', '');
  L.push(tailCommon(3), '');
  return L.join('\n');
}

// =============================================================================================
// INTERPRETATIONS
// =============================================================================================
function buildInterp() {
  const L = [];
  L.push('# ReCARES survey: all questions, answers and intended interpretation', '');
  L.push('Source: the generated v4 instrument (`survey/instrumentV4.json`, built from `survey/draftInstrumentV4.ts`), per-answer meanings from `docs/survey-docs-prose.json`, objectives from `survey/objectives.ts`. This file is generated by `scripts/build-survey-docs.cjs`.', '');
  L.push('**Versioning rule:** v3 is published and read-only. v4 is a new draft. Do not merge v3 and v4 responses for a code whose wording or answer list changed. Analyze them separately.', '');
  L.push(`> Count note: this file lists ${TOTAL} question rows in ${catOrder.length} categories on ${STEPS.length} pages, counted from the rows below.`, '');
  L.push('## How to read', '');
  L.push('- **Intended interpretation**: what the researchers read the answers to this question as showing.');
  L.push('- **Objective**: the project objective(s) the question serves, primary first. The adviser asked that every question match an objective, so the team can explain why each feature exists. The codes are listed in "Objective codes" below.');
  L.push('- **Per-answer meaning**: the plain-language sentence for each choice.');
  L.push('- **Scales**: scale questions use direct questions with their own five labels, low to high (shown under Possible answers). Follow-up rules read the position 1 to 5. N/A, where offered, never signals.');
  L.push(`- **(reverse)**: reverse-coded; flip before combining scores. Items: ${REVERSE.join(', ')}.`);
  L.push('- **Shown to**: the rule that decides when the question is asked. Resident types come from A1: 1 owner living in unit, 2 OFW owner, 3 absentee owner, 4 household member of homeowner, 5 tenant/lessee, 6 household member of tenant.');
  L.push('- **General resident**: someone with no HOA transaction experience to report. That is a resident whose answer to A10 is another household member, a caregiver or representative, or the owner or landlord (tenants only), or who answered "I have not done any HOA transaction" in A11 (A11 is asked only of handlers). General residents skip the experience questions (see "General resident gating" at the end) and still answer awareness, interest, and preference questions.');
  L.push('- Hidden questions are stored as `not_shown`. "Prefer not to say" is an answer, not a blank.', '', '---', '');
  L.push('## Objective codes', '', 'Every question carries an objective code (see `survey/objectives.ts`). Codes follow section 1.3 of the paper. O-ROUTE is a survey-only code for questions that route respondents or define comparison groups.', '', OBJECTIVE_TABLE(), '');
  L.push('Why residents need each category (answers the adviser\'s "why do residents need this?"):', '', WHY_LIST(), '', '---', '');
  for (const p of catOrder) {
    L.push(`## ${catTitle(p)}`, '', `_${prose.categories[p].intro}_`, '');
    for (const q of catQs[p]) {
      L.push(`### ${q.code}. ${q.text}`, '');
      L.push(`- **Type:** ${TYPE_LABEL[q.type]}${isReverse(q) ? ' (reverse)' : ''} · **Page:** ${pageOf(q)}${SCREENERS.includes(q.code) ? ' · **Screening question**' : ''}`);
      L.push(`- **Shown to:** ${shownTo(q)}`);
      L.push(`- **Objective:** ${objectiveText(q)}`);
      L.push(`- **Possible answers:** ${answersSummary(q)}`);
      L.push(`- **Intended interpretation:** ${purposeOf(q)}`);
      L.push(`- **Effect on the project:** ${effectOf(q)}`);
      const ans = answerLines(q).filter((a) => !a.note);
      if (ans.length && q.type !== 'text' && q.type !== 'number') {
        L.push('- **Per-answer meaning:**');
        ans.forEach((a) => L.push(`  - \`${a.id}\`: ${a.text}`));
      }
      L.push('');
    }
  }
  L.push(tailCommon(2), '');
  return L.join('\n');
}

// =============================================================================================
// FLOWCHART HTML
// =============================================================================================
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function a1Subset(q) {
  let c = q.showWhen;
  if (!c) return [1, 2, 3, 4, 5, 6];
  for (const r of M.conditionRefs(c)) if (r !== 'A1') c = M.dropConditionRef(c, r);
  return [1, 2, 3, 4, 5, 6].filter((v) => M.evalCondition(c, { A1: v }));
}
const A1_NAMES = {
  '1,2,3': ['A1 = 1, 2 or 3', 'Owners'],
  '1,2,3,4': ['A1 = 1 to 4', 'Homeowner types'],
  '4,6': ['A1 = 4 or 6', 'Household members'],
  '5,6': ['A1 = 5 or 6', 'Tenants and tenant household members'],
  '5': ['A1 = 5', 'Tenants'],
  '4': ['A1 = 4', 'Household members of an owner'],
  '6': ['A1 = 6', 'Household members of a tenant'],
  '1,2,3,4,5,6': ['All types', 'All resident types'],
};
function buildHtml() {
  const old = fs.readFileSync(path.join(root, 'docs/survey-logic-flowchart.html'), 'utf8');
  const css = old.slice(old.indexOf('<style>'), old.indexOf('</style>') + 8)
    .replace('repeat(6,minmax(250px,1fr))', 'repeat(5,minmax(250px,1fr))')
    .replace('.expwrap{grid-column:6 / span 2;grid-row:2', '.expwrap{grid-column:4 / span 2;grid-row:2');
  const groups = new Map(); // key -> {cls, chip, title, note, d, qs}
  const everyone = [];
  const addGroup = (key, meta, q) => {
    if (!groups.has(key)) groups.set(key, { ...meta, qs: [] });
    groups.get(key).qs.push(q);
  };
  for (const q of Q) {
    const refs = new Set();
    M.conditionRefs(q.showWhen, refs);
    const scr = SCREENERS.filter((s) => refs.has(s));
    const fu = [...refs].filter((r) => !SCREENERS.includes(r));
    q._fu = fu;
    const sub = a1Subset(q);
    const nm = A1_NAMES[sub.join(',')] || [`A1 = ${sub.join(', ')}`, 'Some resident types'];
    const exp = scr.includes('A10') || scr.includes('A11');
    if (SCREENERS.includes(q.code) && (q.code === 'A11' || q.code === 'A10')) { everyone.push(q); continue; }
    if (scr.length === 0) { everyone.push(q); continue; }
    if (scr.includes('A4')) addGroup('ac', { cls: 'c-ac', chip: 'A4 = Yes', title: 'Accessibility detail', note: 'Yes opens the kind of difficulty, its follow-ups, AC14 and F6. No or prefer not to say skips them.', d: 'd5' }, q);
    else if (scr.includes('A13')) addGroup('om', { cls: 'c-om', chip: 'A13 = Yes', title: 'Owner mirror (renting out your unit)', note: 'The owner side of the tenant orientation questions.', d: 'd2' }, q);
    else if (exp) {
      const key = 'exp-' + sub.join(',');
      const label = sub.length === 6 ? ['Experience gate', 'Transaction experience (all resident types)'] : [`Experience and ${nm[0]}`, nm[1] + ': transactions'];
      addGroup(key, { cls: 'c-exp', chip: label[0], title: label[1], note: sub.length === 6 ? 'Current HOA service access, registration, and the experience items of every other category.' : 'Needs both the resident type and the experience gate.', d: 'exp', wide: sub.length === 6 }, q);
    } else addGroup('typ-' + sub.join(','), { cls: 'c-typ', chip: nm[0], title: nm[1], note: sub.length === 2 && sub[0] === 4 ? 'Asks who handles HOA matters (A10).' : 'Shown by resident type.', d: 'd1' }, q);
  }
  const li = (q) => `<li${SCREENERS.includes(q.code) ? ' class="scr"' : ''} id="q-${q.code}"><b>${q.code}</b><span>${esc(q.text)}${q._fu.length ? ` <i class="fu">↳ ${q._fu.join(', ')}</i>` : ''}</span></li>`;
  const byPage = (qs) => {
    const m = new Map();
    qs.forEach((q) => { const t = stepOf.get(q.stepId).title; if (!m.has(t)) m.set(t, []); m.get(t).push(q); });
    return m;
  };
  const card = (g, id) => {
    const pages = byPage(g.qs);
    const body = [...pages].map(([t, qs]) => `<h4>${esc(t)} <em>${qs.length}</em></h4><ul>${qs.map(li).join('')}</ul>`).join('');
    return `<article class="card ${g.cls}" id="card-${id}"><header><span class="chip">${esc(g.chip)}</span><h3>${esc(g.title)}</h3><span class="n">${g.qs.length} question${g.qs.length === 1 ? '' : 's'}</span></header><p class="note">${esc(g.note)}</p><div class="qs${g.qs.length > 14 ? ' cols2' : ''}">${body}</div></article>`;
  };
  const gl = [...groups].map(([k, g], i) => ({ id: 'R' + (i + 1), g }));
  const col = (d) => gl.filter((x) => x.g.d === d).map((x) => card(x.g, x.id)).join('\n  ');
  const expCards = gl.filter((x) => x.g.d === 'exp');
  const diamond = (n, code, d, tag) => {
    const q = byCode.get(code);
    const ans = q.options ? `<ul class="ans">${q.options.map((o) => `<li>${q.numericValues ? `<b>${o.id}</b> ` : ''}${esc(o.label)}</li>`).join('')}</ul>` : '';
    const reach = (dependents[code] || []).length;
    return `<div class="dwrap" id="w-${d}"><div class="diamond" id="${d}"><div><small>Screening Q${n} · ${code}</small><span>${esc(q.text)}</span></div></div>${ans}<div class="tag">${esc(tag)} ${reach} follow-up rules</div></div>`;
  };
  const order = ['A1', 'A13', 'A10', 'A11', 'A4'];
  const dia = order.map((c, i) => diamond(i + 1, c, 'd' + (i + 1), 'Reaches'));
  const stack = (d) => `<div class="stack" id="col-${d}">${col(d)}</div>`;
  const evCounts = byPage(everyone);
  const evHtml = [...evCounts].map(([t, qs]) => `<article class="card c-all"><header><h3>${esc(t)}</h3><span class="n">${qs.length}</span></header><div class="qs"><ul>${qs.map(li).join('')}</ul></div></article>`).join('');
  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ReCARES survey logic flowchart</title>
${css}</head><body><div class="page">
<h1>ReCARES resident survey: screening logic flowchart (v4)</h1>
<p class="lead">Five screening questions decide the route. Read left to right: each diamond is a screening question, and the cards below it list every question that its answer switches on. A10 (who handles HOA matters) and A11 (main channel, asked only of handlers) feed the green gate, which removes the experience questions for <b>general residents</b>. Totals: ${TOTAL} questions, ${catOrder.length} categories, ${STEPS.length} pages. Generated by <code>scripts/build-survey-docs.cjs</code>.</p>
<div class="legend">
<span><i class="sw" style="background:var(--typ)"></i>Gated by resident type (A1)</span>
<span><i class="sw" style="background:var(--om)"></i>Owner rents out (A13)</span>
<span><i class="sw" style="background:var(--exp)"></i>Needs HOA experience (A10, A11)</span>
<span><i class="sw" style="background:var(--ac)"></i>Accessibility (A4)</span>
<span><i class="sw" style="background:var(--all)"></i>Everyone</span>
<span><i class="fu">↳ B14, B7</i> follow-up: shown only after those earlier answers also qualify</span>
<span><span style="background:#fffbea;padding:0 4px"><b style="color:#92400e">A1</b></span> screening question</span>
</div>

<div id="flow">
<svg id="edges"><defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#7b8794"/></marker></defs></svg>
<div class="row" id="toprow">
<div class="start span2" id="start">Resident opens the survey</div>
<div class="span2">${dia[0]}
 ${stack('d1')}</div>
<div class="span2">${dia[1]}
 ${stack('d2')}</div>
<div>${dia[2]}</div>
<div>${dia[3]}</div>
<div class="span2">${dia[4]}
 ${stack('d5')}</div>

<div class="expwrap">
 <div class="gaterow"><div class="gate" id="gate"><div><small>Experience gate</small><span>A10 is I do or It varies, and A11 is a channel?</span></div></div>
 <div class="gen" id="gen"><b>General resident.</b> Every card below is hidden and stored as <code>not_shown</code>. They still answer all the “Everyone” questions further down.</div></div>
 <div class="expstack" id="expstack">
  ${expCards.map((x) => (x.g.wide ? `<div class="wide">${card(x.g, x.id)}</div>` : card(x.g, x.id))).join('\n  ')}
 </div>
</div>
</div>
</div>

<div class="allhead" id="allhead"><span class="chip">No screening gate</span><h2>Everyone sees these (${everyone.length} questions)</h2><span class="n" style="color:var(--mut)">Includes the screening questions A1, A10, A11 and A4 and every follow-up that depends only on earlier answers.</span></div>
<div class="allgrid" id="allgrid">${evHtml}</div>
<p class="foot">Source: <code>survey/instrumentV4.json</code>, grouped by what each question requires from the screening answers. A follow-up inside a card (the ↳ items) still needs those earlier answers to qualify. Counts: owner who handles HOA matters ${persona('o1').n}, owner who rents out ${persona('o2').n}, general resident owner ${persona('o4').n}, tenant who handles ${persona('t1').n}, tenant whose landlord handles ${persona('t2').n}.</p>
</div>

<script>
(function(){
 var svg=document.getElementById('edges'),flow=document.getElementById('flow');
 function box(el){var r=el.getBoundingClientRect(),f=flow.getBoundingClientRect();return{l:r.left-f.left,r:r.right-f.left,t:r.top-f.top,b:r.bottom-f.top,cx:(r.left+r.right)/2-f.left,cy:(r.top+r.bottom)/2-f.top};}
 function mk(d,dash,arrow){var p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);p.setAttribute('fill','none');p.setAttribute('stroke','#7b8794');p.setAttribute('stroke-width','1.6');if(dash)p.setAttribute('stroke-dasharray','5 4');if(arrow)p.setAttribute('marker-end','url(#ar)');svg.appendChild(p);}
 function P(d){mk(d,false,true);}
 function L(d){mk(d,false,false);}
 function T(x,y,s,anchor){var t=document.createElementNS('http://www.w3.org/2000/svg','text');t.setAttribute('x',x);t.setAttribute('y',y);t.setAttribute('font-size','10.5');t.setAttribute('fill','#52606d');if(anchor)t.setAttribute('text-anchor',anchor);t.textContent=s;svg.appendChild(t);}
 function draw(){
  Array.prototype.slice.call(svg.querySelectorAll('path:not(defs path),text')).forEach(function(n){n.remove();});
  var $=function(i){return document.getElementById(i);};
  var f=flow.getBoundingClientRect();svg.setAttribute('viewBox','0 0 '+f.width+' '+f.height);
  var s=box($('start')),d=['d1','d2','d3','d4','d5'].map(function(i){return box($(i));});
  P('M'+s.r+','+d[0].cy+'H'+d[0].l);
  for(var i=0;i<4;i++){P('M'+d[i].r+','+d[i].cy+'H'+d[i+1].l);}
  T((d[0].r+d[1].l)/2,d[1].cy-6,'A1 = 1 to 3','middle');
  T((d[3].r+d[4].l)/2,d[4].cy-6,'all','middle');
  [['d1','col-d1'],['d2','col-d2'],['d5','col-d5']].forEach(function(c){
   var col=$(c[1]);var cards=Array.prototype.slice.call(col.querySelectorAll('.card'));if(!cards.length)return;
   var dia=box($(c[0])),tb=box($(c[0]).parentNode.querySelector('.tag'));
   var bs=cards.map(box);var rx=bs[0].l-14,last=0;bs.forEach(function(b){b.ty=b.t+16;last=Math.max(last,b.ty);});
   L('M'+dia.cx+','+tb.b+'V'+(tb.b+10)+'H'+rx+'V'+last);
   bs.forEach(function(b){P('M'+rx+','+b.ty+'H'+b.l);});
  });
  var g=box($('gate')),t3=box($('d3').parentNode.querySelector('.tag')),t4=box($('d4').parentNode.querySelector('.tag'));
  L('M'+d[2].cx+','+t3.b+'V'+(t3.b+16)+'H'+g.cx);
  L('M'+d[3].cx+','+t4.b+'V'+(t4.b+16)+'H'+g.cx);
  P('M'+g.cx+','+(t3.b+16)+'V'+g.t);
  var gen=box($('gen')),es=box($('expstack'));
  P('M'+g.r+','+g.cy+'H'+gen.l);T((g.r+gen.l)/2,g.cy-6,'no','middle');
  P('M'+g.cx+','+g.b+'V'+es.t);T(g.cx+8,(g.b+es.t)/2+4,'yes → full path');
  var h=box($('allhead'));var rail=10;
  L('M'+s.cx+','+s.b+'V'+(s.b+8)+'H'+rail+'V'+h.cy);P('M'+rail+','+h.cy+'H'+(h.l+26));
  T(rail+8,s.b+24,'every respondent');
 }
 window.addEventListener('load',draw);window.addEventListener('resize',draw);setTimeout(draw,400);
})();
</script></body></html>
`;
  return html;
}

// ---- link check ----------------------------------------------------------------------------
function checkLinks(name, md) {
  const heads = new Set();
  for (const l of md.split('\n')) {
    const m = l.match(/^#{1,6} (.*)$/);
    if (m) heads.add(slug(m[1]));
  }
  const bad = new Set();
  for (const m of md.matchAll(/\]\(#([^)]+)\)/g)) if (!heads.has(m[1])) bad.add(m[1]);
  if (bad.size) throw new Error(`${name}: broken anchors ${[...bad].join(', ')}`);
}
const dash = /\u2014/;

const guide = buildGuide();
const interp = buildInterp();
checkLinks('guide', guide);
checkLinks('interpretations', interp);
const html = buildHtml();
// Do not let a resident-facing em dash slip in from the instrument.
for (const q of Q) if (dash.test(q.text) || (q.options || []).some((o) => dash.test(o.label))) console.warn('em dash in question text:', q.code);
fs.writeFileSync(path.join(root, 'docs/survey-logic-and-question-guide.md'), guide);
fs.writeFileSync(path.join(root, 'docs/survey-questions-and-interpretations.md'), interp);
fs.writeFileSync(path.join(root, 'docs/survey-logic-flowchart.html'), html);
console.log(`guide ${guide.split('\n').length} lines, interpretations ${interp.split('\n').length} lines, flowchart ${html.length} bytes`);
console.log(`${TOTAL} questions, ${catOrder.length} categories, ${STEPS.length} pages`);
