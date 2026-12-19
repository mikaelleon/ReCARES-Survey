/* Branching tests for instrument v4. Run: node scripts/test-survey-v4-branching.cjs */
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

const inst = JSON.parse(fs.readFileSync(path.join(root, 'survey/instrumentV4.json'), 'utf8'));
const { normalizeAnswers, questionVisible, findQuestion, conditionRefs } = require(path.join(root, 'survey/model.ts'));
const { lintInstrument } = require(path.join(root, 'survey/lint.ts'));

const results = [];
const check = (name, ok, detail) => {
  results.push(ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && detail ? ' :: ' + detail : ''}`);
};

const fill = (...pairs) => {
  let a = {};
  for (const [k, v] of pairs) a = normalizeAnswers(inst, { ...a, [k]: v });
  return a;
};
const visible = (a) => inst.questions.filter((q) => questionVisible(q, a));
const stats = (a) => {
  const v = visible(a);
  return { q: v.length, pages: new Set(v.map((x) => x.stepId)).size, codes: new Set(v.map((x) => x.code)) };
};

// ---- Path counts (from the dev preview) ----
const paths = [
  ['nothing answered', [], 146, 17],
  ['A1=1 i_do walk_in', [['A1', 1], ['A10', 'i_do'], ['A11', 'walk_in']], 153, 18],
  ['A1=1 it_varies walk_in', [['A1', 1], ['A10', 'it_varies'], ['A11', 'walk_in']], 153, 18],
  ['A1=1 i_do no_transaction_yet', [['A1', 1], ['A10', 'i_do'], ['A11', 'no_transaction_yet']], 111, 15],
  ['A1=1 household_member', [['A1', 1], ['A10', 'household_member']], 110, 15],
  ['A1=1 caregiver_or_rep', [['A1', 1], ['A10', 'caregiver_or_rep']], 110, 15],
  ['A1=1 A13=yes i_do walk_in', [['A1', 1], ['A13', 'yes'], ['A10', 'i_do'], ['A11', 'walk_in']], 159, 18],
  ['A1=1 i_do walk_in A4=yes', [['A1', 1], ['A10', 'i_do'], ['A11', 'walk_in'], ['A4', 'yes']], 156, 18],
  ['A1=5 i_do walk_in', [['A1', 5], ['A10', 'i_do'], ['A11', 'walk_in']], 166, 19],
  ['A1=5 owner_or_landlord', [['A1', 5], ['A10', 'owner_or_landlord']], 120, 17],
  ['A1=4 i_do walk_in', [['A1', 4], ['A10', 'i_do'], ['A11', 'walk_in']], 151, 18],
  ['A1=4 household_member', [['A1', 4], ['A10', 'household_member']], 108, 15],
];
for (const [name, pairs, q, pg] of paths) {
  const s = stats(fill(...pairs));
  check(`path ${name}: ${q} q / ${pg} pages`, s.q === q && s.pages === pg, `got ${s.q} q / ${s.pages} pages`);
}
{
  const withA4 = stats(fill(['A1', 1], ['A10', 'i_do'], ['A11', 'walk_in'], ['A4', 'yes']));
  const noA4 = stats(fill(['A1', 1], ['A10', 'i_do'], ['A11', 'walk_in']));
  check('F6 visible when A4=yes', withA4.codes.has('F6'));
  check('F6 hidden without A4', !noA4.codes.has('F6'));
}

// ---- A11 hidden for non-handlers ----
for (const [a1, v] of [[1, 'household_member'], [1, 'caregiver_or_rep'], [5, 'owner_or_landlord']]) {
  check(`A11 hidden for A10=${v}`, !stats(fill(['A1', a1], ['A10', v])).codes.has('A11'));
}
check('A11 shown for A10=i_do', stats(fill(['A1', 1], ['A10', 'i_do'])).codes.has('A11'));

// ---- No forward references ----
{
  const idx = new Map(inst.questions.map((q, i) => [q.code, i]));
  const bad = [];
  for (const q of inst.questions) {
    for (const key of ['showWhen', 'skipCodeWhen', 'requiredWhen']) {
      if (!q[key]) continue;
      for (const r of conditionRefs(q[key])) if (idx.has(r) && idx.get(r) > idx.get(q.code)) bad.push(`${q.code}.${key}->${r}`);
    }
  }
  check('no question rule reads a later question', bad.length === 0, bad.join(', '));
}

// ---- Removed codes absent ----
{
  const trim = JSON.parse(fs.readFileSync(path.join(root, 'dev-preview/layout/trim.json'), 'utf8'));
  const present = trim.remove.filter((c) => inst.questions.some((q) => q.code === c));
  check(`all ${trim.remove.length} removed codes absent`, present.length === 0, present.join(', '));
}

// ---- Structure ----
{
  const seen = new Set(), dup = [];
  for (const q of inst.questions) (seen.has(q.code) ? dup.push(q.code) : seen.add(q.code));
  check('no duplicate codes', dup.length === 0, dup.join(', '));
  const badLikert = inst.questions.filter((q) => q.type === 'likert' && q.scaleLabels && q.scaleLabels.length !== 5).map((q) => q.code);
  check('every likert scaleLabels has 5 labels', badLikert.length === 0, badLikert.join(', '));
  const bad = [];
  for (const q of inst.questions) {
    for (const key of ['showWhen', 'skipCodeWhen', 'requiredWhen']) {
      if (q[key]) for (const r of conditionRefs(q[key])) if (!seen.has(r)) bad.push(`${q.code}.${key}->${r}`);
    }
  }
  check('every condition refers to an existing code', bad.length === 0, bad.join(', '));
  const stepIds = new Set(inst.steps.map((s) => s.id));
  const orphan = inst.questions.filter((q) => !stepIds.has(q.stepId)).map((q) => q.code);
  check('every question belongs to a real step', orphan.length === 0, orphan.join(', '));
}

// ---- skipCode behaviour ----
{
  const a = fill(['A1', 1], ['A10', 'i_do'], ['A11', 'walk_in']);
  const f6 = findQuestion(inst, 'F6');
  check('F6 skipCode=not_shown when A4 not yes', f6.skipCode === 'not_shown' && a.F6 === 'not_shown', `F6=${a.F6}`);
  const b = fill(['A1', 1], ['A10', 'i_do'], ['A11', 'walk_in'], ['A4', 'yes']);
  check('F6 skipCode cleared when A4=yes', b.F6 === undefined, `F6=${b.F6}`);
}

// ---- Page splitting and counter ----
{
  const { visibleQuestions, groupQuestionRoots, splitIntoChunks, countRemainingQuestions, MAX_CARDS_PER_PAGE } = require(path.join(root, 'survey/model.ts'));
  check('max cards per page is 6', MAX_CARDS_PER_PAGE === 6);
  for (const [name, pairs] of paths) {
    const a = fill(...pairs);
    let before = 0, after = 0;
    const problems = [];
    for (const step of inst.steps) {
      const vis = visibleQuestions(inst, step.id, a);
      if (!vis.length) continue;
      const { roots } = groupQuestionRoots(vis);
      const chunks = splitIntoChunks(roots);
      before += 1;
      after += chunks.length;
      const flat = chunks.flat().map((q) => q.code);
      if (flat.length !== roots.length || new Set(flat).size !== roots.length) problems.push(`${step.id}: cards not covered once`);
      const rootCodes = new Set(roots.map((q) => q.code));
      if (chunks.some((c) => !rootCodes.has(c[0].code))) problems.push(`${step.id}: chunk starts with a follow-up`);
      if (chunks.some((c) => c.length > MAX_CARDS_PER_PAGE)) problems.push(`${step.id}: chunk over 6`);
      if (chunks.length > 1 && chunks.some((c) => c.length < 3)) problems.push(`${step.id}: chunk under 3 (${chunks.map((c) => c.length)})`);
    }
    const c = countRemainingQuestions(inst, a);
    if (c.answered + c.remaining !== c.total) problems.push('counter total');
    check(`chunks ${name}: ${before} steps -> ${after} pages`, problems.length === 0, problems.join('; '));
    // One source of truth: the review list, the pager and the send button agree on the missing count.
    const { missingRequiredQuestions, stepAccess } = require(path.join(root, 'survey/model.ts'));
    const list = missingRequiredQuestions(inst, a);
    let gap = 0;
    stepAccess(inst, a).missing.forEach((n) => { gap += n; });
    check(`missing count ${name}: list ${list.length} = pager ${gap}`, list.length === gap);
  }
}

// ---- Lint ----
{
  const errs = lintInstrument(inst).filter((i) => i.level === 'error');
  check('lint has no errors', errs.length === 0, errs.slice(0, 3).map((e) => e.message).join(' | '));
}

const passed = results.filter(Boolean).length;
console.log(`\nSummary: ${passed} passed, ${results.length - passed} failed of ${results.length}`);
process.exit(results.length === passed ? 0 : 1);
