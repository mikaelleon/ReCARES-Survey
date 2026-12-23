/* Every question a resident can have answered shows up in analytics, with its own wording. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Module = require('module');
const ts = require('typescript');

const root = path.resolve(__dirname, '../..');
const resolveOrig = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (request.startsWith('@/')) request = path.join(root, request.slice(2));
  return resolveOrig.call(this, request, ...rest);
};
require.extensions['.ts'] = (mod, file) => {
  const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: 'commonjs', target: 'es2020', esModuleInterop: true },
  });
  mod._compile(out.outputText, file);
};
const load = (p) => require(path.join(root, p));

const { buildQuestionResults } = load('components/admin/analytics/questionBreakdown.ts');
const { mapResponseDocs } = load('lib/admin/mapSurveyResponse.ts');
const data = load('lib/admin/dataAnalytics.ts');
const widgets = load('lib/admin/extendedWidgets.ts');

const INSTRUMENTS = new Map([
  ['v1', load('survey/defaultInstrument.ts').DEFAULT_INSTRUMENT],
  ['v2', load('survey/draftInstrumentV2.ts').DRAFT_INSTRUMENT_V2],
  ['v4', load('survey/instrumentV4.json')],
]);
// scripts/publish-live-override.mjs publishes the v4 questions as v5 and later.
INSTRUMENTS.set('v5', INSTRUMENTS.get('v4'));

const stored = (q, id) => (q.numericValues ? Number(id) : id);

/** One plausible answer per question. */
function sample(q) {
  if (q.type === 'single') return stored(q, q.options[0].id);
  if (q.type === 'multi') return [q.options[0].id];
  if (q.type === 'likert') return 4;
  if (q.type === 'nested_multi') return [q.categories[0].id];
  if (q.type === 'number') return 3;
  return 'a private sentence';
}

const records = (version, answers, extra = {}) =>
  mapResponseDocs([{ id: `${version}-${Math.random()}`, data: () => ({ instrumentVersion: version, submittedDate: '2026-02-01', answers, ...extra }) }]);

for (const [version, inst] of INSTRUMENTS) {
  test(`${version}: every question code is covered with its wording, labels and counts`, () => {
    const answers = Object.fromEntries(inst.questions.map((q) => [q.code, sample(q)]));
    const results = buildQuestionResults(records(version, answers), INSTRUMENTS);
    const byCode = new Map(results.map((r) => [r.code, r]));
    for (const q of inst.questions) {
      const r = byCode.get(q.code);
      assert.ok(r, `${version} ${q.code} missing`);
      assert.equal(r.text, q.text, q.code);
      assert.equal(r.answered, 1, q.code);
      if (q.type === 'single' || q.type === 'multi') {
        assert.deepEqual(r.rows.map((row) => row.label), q.options.map((o) => o.label), q.code);
        assert.equal(r.rows[0].count, 1, q.code);
        assert.equal(r.rows[0].pct, 100, q.code);
      }
      if (q.type === 'likert') {
        assert.equal(r.mean, 4, q.code);
        assert.equal(r.rows[3].count, 1, q.code);
        if (q.scaleLabels) assert.equal(r.rows[0].label, `1. ${q.scaleLabels[0]}`, q.code);
      }
      if (q.type === 'text') {
        assert.equal(r.written, 1, q.code);
        assert.equal(r.rows.length, 0, q.code);
      }
    }
    assert.equal(results.length, inst.questions.length);
    assert.ok(!JSON.stringify(results).includes('a private sentence'), 'free text must not be charted');
  });
}

test('missing answers are not invented and branched questions use who was asked', () => {
  const rows = [...records('v4', { A4: 'yes', AC1: ['difficulty_seeing'] }), ...records('v4', { A4: 'no' })];
  const results = buildQuestionResults(rows, INSTRUMENTS);
  const ac1 = results.find((r) => r.code === 'AC1');
  assert.deepEqual([ac1.asked, ac1.answered, ac1.notShown], [1, 1, 1]);
  const s1 = results.find((r) => r.code === 'S1');
  assert.equal(s1.answered, 0);
  assert.equal(s1.mean, null);
  for (const value of Object.values(rows[0].section2)) assert.equal(value, null);
});

test('Not applicable stays out of the scale percentages', () => {
  const rows = [...records('v4', { S1: 5 }), ...records('v4', { S1: 'not_applicable' })];
  const s1 = buildQuestionResults(rows, INSTRUMENTS).find((r) => r.code === 'S1');
  assert.deepEqual([s1.answered, s1.base, s1.notApplicable, s1.mean], [2, 1, 1, 5]);
  assert.equal(s1.rows[4].pct, 100);
});

test('versions that word a question differently are never pooled', () => {
  const rows = [...records('v1', { S1: 5 }), ...records('v4', { S1: 5 })];
  const s1 = buildQuestionResults(rows, INSTRUMENTS).filter((r) => r.code === 'S1');
  assert.equal(s1.length, 2);
  assert.deepEqual(s1.map((r) => r.versions), [['v4'], ['v1']]);
});

test('codes with no loaded wording are still listed, without printing typed text', () => {
  const results = buildQuestionResults(records('v4', { A7: 'female', ZZ1: 'call me at home' }), INSTRUMENTS);
  assert.equal(results.find((r) => r.code === 'A7').rows[0].label, 'female');
  assert.equal(results.find((r) => r.code === 'ZZ1').written, 1);
  assert.ok(!JSON.stringify(results).includes('call me at home'));
});

test('FN13 counts as the accessible version in v2 and as read aloud in v4', () => {
  const rows = [...records('v2', { FN13: 'essential' }), ...records('v4', { FN13: 'not_important' })];
  const byCode = new Map(data.scaleRows(rows, data.FEATURE_ITEMS).map((r) => [r.code, r]));
  assert.deepEqual([byCode.get('F6').n, byCode.get('F6').mean], [1, 5]);
  assert.deepEqual([byCode.get('FN13').n, byCode.get('FN13').mean], [1, 1]);
  const ranked = new Map(widgets.rankFeatures(rows).map((f) => [f.featureId, f]));
  assert.equal(ranked.get('F6').averageLikelihood, 5);
  assert.equal(ranked.get('FN13').averageLikelihood, 1);
});

test('every v4 feature question is in the features chart', () => {
  const codes = new Set(data.FEATURE_ITEMS.flatMap((i) => [i.code, ...(i.alt ?? [])]));
  for (const q of INSTRUMENTS.get('v4').questions) {
    if (/^FN\d+$/.test(q.code) && q.type === 'single') assert.ok(codes.has(q.code), q.code);
  }
});

test('problem shares are of the residents asked, not of everyone', () => {
  const rows = [...records('v1', { O1: ['water_supply'], A2: 'Phase 1' }), ...records('v4', { A2: 'Phase 1' })];
  assert.equal(data.problemRanking(rows)[0].pct, 100);
  assert.equal(data.problemsByPhase(rows).rows[0].cells[0].pct, 100);
  assert.equal(widgets.openProblems(rows)[0].pct, 100);
});

test('service quality reads higher as better in every version', () => {
  // Worst service: hours hard, always visit, slow replies.
  assert.equal(widgets.serviceQualityGauge(records('v1', { S1: 5, S2: 5, S3: 1 })).average, 1);
  assert.equal(widgets.serviceQualityGauge(records('v4', { S1: 1, S2: 5, S3: 1 })).average, 1);
});
