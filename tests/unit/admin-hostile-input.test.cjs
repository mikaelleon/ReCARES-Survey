/* CSV formula injection and hostile response documents. Run: npm run test:unit */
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

const { csvEscape } = load('lib/admin/csvDownload.ts');
const { buildCsv } = load('lib/admin/analytics.ts');
const { buildInterviewContactsCsv } = load('lib/admin/interviewAnalytics.ts');
const { mapResponseDocs, sanitizeAnswers } = load('lib/admin/mapSurveyResponse.ts');
const { withSubmissionNumbers } = load('lib/admin/submissionLabel.ts');
const widgets = load('lib/admin/extendedWidgets.ts');
const data = load('lib/admin/dataAnalytics.ts');
const { buildIndividualAnswers } = load('lib/admin/individualAnswers.ts');
const { DEFAULT_INSTRUMENT } = load('survey/defaultInstrument.ts');
const instrumentV4 = load('survey/instrumentV4.json');

test('csvEscape neutralizes formula cells', () => {
  const bad = ['=1+1', '+cmd|x', '-2+3', '@SUM(A1)', '\tfoo', '\rfoo', '  =1', '\n=1', ' \n\t@x', '\uFF1D1', '-', '=HYPERLINK("http://x","y")'];
  for (const v of bad) assert.ok(csvEscape(v).startsWith(`"'`), JSON.stringify(v));
});

test('csvEscape leaves numbers and ordinary text alone, and quotes', () => {
  for (const v of ['-5', '+3.2', -5, 3.2, '-.5', '1e-3', 'a=b', 'x@y.com', 'Phase 1', '']) {
    assert.equal(csvEscape(v), `"${v}"`);
  }
  assert.equal(csvEscape('say "hi", ok'), '"say ""hi"", ok"');
  assert.equal(csvEscape(null), '""');
  assert.equal(csvEscape(false), '"false"');
});

test('response and interview exports are neutralized', () => {
  const [record] = mapResponseDocs([
    { id: 'r1', data: () => ({ submittedDate: '=1+1', instrumentVersion: '@evil', answers: { A2: '=cmd' } }) },
  ]);
  const csv = buildCsv([record]);
  for (const v of ['=1+1', '@evil', '=cmd']) assert.ok(csv.includes(`"'${v}"`), v);

  const invites = buildInterviewContactsCsv([
    {
      id: 'i1', email: '=HYPERLINK("x")', addressAs: undefined, interviewFormat: 'Online',
      preferredDays: ['+Monday'], preferredTime: 'Other', preferredTimeOther: '\n-2+3',
      submittedAt: '2026-01-01', contactStatus: 'not_contacted', notes: [],
    },
  ]);
  assert.ok(invites.includes(`"'=HYPERLINK(""x"")"`));
  assert.ok(invites.includes(`"'+Monday"`));
  assert.ok(invites.includes(`"'\n-2+3"`));
});

test('row id is the document id, not a forged responseId', () => {
  const rows = mapResponseDocs([{ id: 'forged', data: () => ({ responseId: 'victim' }) }]);
  assert.equal(rows[0].id, 'forged');
});

const hostileValue = { toString: 'x', valueOf: 'y' };
const codes = [...new Set([...DEFAULT_INSTRUMENT.questions, ...instrumentV4.questions].map((q) => q.code))];
const variants = [hostileValue, 7, 'toString', null, [hostileValue, null, ['a']], { a: { b: 1 } }, true];

test('hostile documents do not crash mapping, sorting, analytics or the answer view', () => {
  const docs = variants.map((v, i) => ({
    id: `h${i}`,
    data: () => ({
      responseId: v, submittedDate: v, status: v, lastStepReached: v, deviceClass: v, instrumentVersion: v,
      answers: Object.fromEntries(
        [...codes, 'O1Details', 'O1_other'].map((c) => [c, v]),
      ),
    }),
  }));
  docs.push(
    { id: 'arr', data: () => ({ answers: [1, 2] }) },
    { id: 'str', data: () => ({ answers: 'nope', submittedDate: 20260101 }) },
    { id: 'none', data: () => undefined },
    { id: 'ok', data: () => ({ submittedDate: '2026-02-01', answers: { O1: ['other'], O1Details: hostileValue } }) },
  );
  const rows = withSubmissionNumbers(mapResponseDocs(docs));
  assert.equal(rows.length, docs.length);
  assert.equal(rows.find((r) => r.id === 'ok').submittedAt, '2026-02-01');
  for (const r of rows) {
    assert.equal(typeof r.submittedAt, 'string');
    assert.ok(['phone', 'computer'].includes(r.deviceClass));
    assert.ok(['partial', 'complete'].includes(r.status));
    buildIndividualAnswers(DEFAULT_INSTRUMENT, r.answers);
    buildIndividualAnswers(instrumentV4, r.answers);
    data.isNonHandler(r);
  }
  // Every exported aggregate that takes just the record list.
  for (const mod of [widgets, data]) {
    for (const [name, fn] of Object.entries(mod)) {
      if (typeof fn !== 'function' || fn.length !== 1 || ['scaleScore', 'isNonHandler', 'residentGroupOf'].includes(name)) continue;
      assert.doesNotThrow(() => fn(rows), name);
    }
  }
  buildCsv(rows);
});

test('a valid response survives sanitizing unchanged', () => {
  const answers = {
    A1: 1, A2: 'Phase 1', B1: ['smartphone'], B2: 99, F1: 4, O1: ['water_supply', 'other'],
    O1Details: { water_supply: ['Low pressure'], water_supply_other: 'x' }, O2: 'text',
  };
  assert.deepEqual(sanitizeAnswers(answers), answers);
});

test('inherited object keys are not scores', () => {
  assert.equal(widgets.scaleScore('toString'), null);
  assert.equal(widgets.waitTimeStat([{ answers: { P4: 'constructor' } }]).answered, 0);
});
