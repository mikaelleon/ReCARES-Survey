/*
 * DEV ONLY. Builds a standalone HTML page that shows the built-in draft survey
 * (survey/draftInstrumentV2.ts) as one long page, grouped in the survey's pages (steps).
 *
 * - Follows the survey's show/hide rules: a question, an answer or a whole page appears only when
 *   the earlier answers allow it. A switch at the top turns the rules off to show everything.
 * - Does not enforce required answers.
 * - Saves nothing: no network, no storage, no cookies, no forms. Reload clears every answer.
 * - Applies PREVIEW-ONLY rewrites from dev-preview/rewrites/output-*.json (scale statements turned
 *   into direct questions, bundled statements split). The survey code itself is not changed.
 *
 * Run: node scripts/build-survey-preview.cjs
 * Output: dev-preview/survey-preview.html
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

const { DRAFT_INSTRUMENT_V2: inst } = require(path.join(root, 'survey/draftInstrumentV2.ts'));
const { QUESTION_OBJECTIVES } = require(path.join(root, 'survey/objectives.ts'));
const { describeConditionPlain, AGREEMENT_LABELS, LIKELIHOOD_LABELS } = require(path.join(root, 'survey/model.ts'));

// ---- preview-only rewrites --------------------------------------------------------------------
const rewrites = {};
const rewriteDir = path.join(root, 'dev-preview', 'rewrites');
if (fs.existsSync(rewriteDir)) {
  for (const f of fs.readdirSync(rewriteDir).filter((n) => /^output-\d+\.json$/.test(n))) {
    try {
      Object.assign(rewrites, JSON.parse(fs.readFileSync(path.join(rewriteDir, f), 'utf8')));
    } catch (e) {
      console.warn(`Skipped ${f}: ${e.message}`);
    }
  }
}
const stats = { direct: 0, kept: 0, split: 0, splitParts: 0 };
const LETTERS = 'abcdef';
const questions = [];
for (const q of inst.questions) {
  const rw = q.type === 'likert' ? rewrites[q.code] : undefined;
  if (!rw) {
    questions.push({ ...q });
  } else if (rw.split && rw.split.length > 1) {
    stats.split += 1;
    rw.split.forEach((p, i) => {
      stats.splitParts += 1;
      questions.push({
        ...q,
        code: `${q.code}_${LETTERS[i]}`,
        _alias: i === 0 ? q.code : undefined,
        _splitOf: q.code,
        _was: q.text,
        text: p.text,
        _labels: p.labels,
        _na: p.na ?? null,
        _flip: !!p.flip,
        allowNA: q.allowNA || !!p.na,
      });
    });
  } else if (rw.keep) {
    stats.kept += 1;
    questions.push({ ...q, text: rw.text || q.text, _was: rw.text && rw.text !== q.text ? q.text : undefined });
  } else if (rw.text && Array.isArray(rw.labels) && rw.labels.length === 5) {
    stats.direct += 1;
    questions.push({ ...q, text: rw.text, _was: q.text, _labels: rw.labels, _na: rw.na ?? null, _flip: !!rw.flip, allowNA: q.allowNA || !!rw.na });
  } else {
    questions.push({ ...q });
  }
}

// ---- preview-only trim: dev-preview/layout/trim.json removes, rewords and re-rules questions ----
const trimFile = path.join(root, 'dev-preview', 'layout', 'trim.json');
const trim = fs.existsSync(trimFile) && !process.env.NO_TRIM ? JSON.parse(fs.readFileSync(trimFile, 'utf8')) : { remove: [], reword: {}, rules: {} };
const removedCodes = new Set(trim.remove || []);
const beforeTrim = questions.length;
for (let i = questions.length - 1; i >= 0; i--) if (removedCodes.has(questions[i].code)) questions.splice(i, 1);
// condSwap: replace every condition equal to "match" with "with" (used to move A14 rules onto the A10 screener)
const swapCond = (node, sw) => {
  if (Array.isArray(node)) return node.map((x) => swapCond(x, sw));
  if (node && typeof node === 'object') {
    if (node.op === sw.match.op && node.q === sw.match.q && JSON.stringify(node.value) === JSON.stringify(sw.match.value)) return JSON.parse(JSON.stringify(sw.with));
    const o = {}; for (const k of Object.keys(node)) o[k] = swapCond(node[k], sw); return o;
  }
  return node;
};
let swapped = 0;
for (const sw of trim.condSwap || []) questions.forEach((q) => { const b = JSON.stringify(q); const n = swapCond(q, sw); if (JSON.stringify(n) !== b) { swapped++; Object.keys(n).forEach((k) => { q[k] = n[k]; }); } });
if (swapped) console.log('condSwap: ' + swapped + ' questions re-pointed');
questions.forEach((q) => {
  const rw = (trim.reword || {})[q.code];
  if (rw) { if (!q._was) q._was = q.text; q.text = rw; }
  if ((trim.rules || {})[q.code]) q.showWhen = trim.rules[q.code];
  const drop = (trim.dropOptions || {})[q.code];
  if (drop && q.options) q.options = q.options.filter((o) => !drop.includes(o.id));
  const dropCat = (trim.dropCategories || {})[q.code];
  if (dropCat && q.categories) q.categories = q.categories.filter((c) => !dropCat.includes(c.id));
  const notes = (trim.optionNotes || {})[q.code];
  if (notes && q.options) q.options = q.options.map((o) => (notes[o.id] ? { ...o, note: notes[o.id] } : o));
  const relabel = (trim.relabelOptions || {})[q.code];
  if (relabel && q.options) q.options = q.options.map((o) => (relabel[o.id] ? { ...o, label: relabel[o.id] } : o));
});
// rename moves a repurposed question to another category and page; subtitles overrides the code-keyed default
for (const q of questions) {
  const to = (trim.rename || {})[q.code];
  if (to) { q.code = to.code; q.stepId = questions.find((x) => x.code === to.after).stepId; delete q.sectionTitle; }
  const subtitle = (trim.subtitles || {})[q.code];
  if (subtitle !== undefined) q.subtitle = subtitle;
}
// add inserts questions written in trim.json; addOptions inserts choices into existing questions
let insertAfter = {};
for (const a of trim.add || []) {
  const anchor = insertAfter[a.after] || a.after;
  const i = questions.findIndex((x) => x.code === anchor);
  if (i < 0) throw new Error('add: unknown anchor ' + anchor);
  // Added questions skip the passes above, so give them their objective tag and subtitle here.
  const added = { stepId: questions[i].stepId, ...a.question };
  const tag = QUESTION_OBJECTIVES[added.code];
  if (tag && !added.objective) added.objective = tag;
  const sub = (trim.subtitles || {})[added.code];
  if (sub !== undefined && added.subtitle === undefined) added.subtitle = sub;
  questions.splice(i + 1, 0, added);
  insertAfter[a.after] = a.question.code;
}
for (const [code, list] of Object.entries(trim.addOptions || {})) {
  const q = questions.find((x) => x.code === code);
  q.options = [...q.options];
  for (const a of list) q.options.splice(q.options.findIndex((o) => o.id === a.after) + 1, 0, a.option);
}
{
  const known = new Set();
  questions.forEach((q) => { known.add(q.code); if (q._alias) known.add(q._alias); });
  const walk = (c, o = []) => { if (!c) return o; if (c.q) o.push(c.q); (c.args || []).forEach((a) => walk(a, o)); return o; };
  const dangling = [];
  questions.forEach((q) => walk(q.showWhen).forEach((r) => { if (!known.has(r)) dangling.push(q.code + ' reads ' + r); }));
  console.log('Trim: removed ' + (beforeTrim - questions.length) + ' questions, ' + questions.length + ' left' + (dangling.length ? '; DANGLING RULES: ' + dangling.join(', ') : '; no dangling rules'));
}

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const para = (s) => esc(s).replace(/\n/g, '<br>');
const rule = (cond) => (cond ? describeConditionPlain(cond, inst) : '');
const jattr = (v) => esc(JSON.stringify(v));

let uid = 0;
const nextName = (code) => `q_${code}_${(uid += 1)}`;

function optionList(q, type) {
  const name = nextName(q.code);
  let lastGroup;
  const out = [];
  for (const o of q.options ?? []) {
    if (o.group && o.group !== lastGroup) out.push(`<div class="grp">${esc(o.group)}</div>`);
    lastGroup = o.group;
    const when = o.showWhen ? `<span class="rule" title="Original rule for this answer">only if ${esc(rule(o.showWhen))}</span>` : '';
    out.push(
      `<label class="opt${o.wide ? ' wide' : ''}"${o.showWhen ? ` data-show="${jattr(o.showWhen)}"` : ''}><input type="${type}" name="${name}" value="${esc(o.id)}">` +
        `<span><b>${esc(o.label)}</b>${o.hint ? `<small>${esc(o.hint)}</small>` : ''}${o.note ? `<small class="note">If chosen: ${esc(o.note)}</small>` : ''}${when}</span></label>`,
    );
  }
  return `<div class="opts cols${q.columns === 2 ? '2' : '1'}">${out.join('')}</div>`;
}

function likert(q) {
  const labels = q._labels ? ['', ...q._labels] : q.scale === 'likelihood' ? LIKELIHOOD_LABELS : AGREEMENT_LABELS;
  const name = nextName(q.code);
  const cells = [1, 2, 3, 4, 5]
    .map((n) => `<label class="lk"><input type="radio" name="${name}" value="${n}"><span>${n}</span><small>${esc(labels[n])}</small></label>`)
    .join('');
  const na = q.allowNA ? `<label class="lk na"><input type="radio" name="${name}" value="not_applicable"><span>N/A</span><small>${esc(q._na || 'Not applicable')}</small></label>` : '';
  return `<div class="likert">${cells}${na}</div>`;
}

function nested(q) {
  const name = nextName(q.code);
  const cats = (q.categories ?? [])
    .map((c) => {
      const items = c.items
        .map((it) => `<label class="opt"><input type="checkbox" name="${name}_${esc(c.id)}"><span><b>${esc(it)}</b></span></label>`)
        .join('');
      return `<details class="cat" open><summary><label><input type="checkbox" name="${name}" value="${esc(c.id)}"> ${esc(c.label)}</label></summary><div class="opts cols1">${items}</div></details>`;
    })
    .join('');
  return `${cats}<label class="opt"><input type="checkbox" name="${name}" value="other"><span><b>Other</b></span></label><label class="opt"><input type="checkbox" name="${name}" value="none_of_these"><span><b>None of these</b></span></label>`;
}

function field(q) {
  switch (q.type) {
    case 'single':
      return optionList(q, 'radio');
    case 'multi':
      return optionList(q, 'checkbox') + (q.maxSelect ? `<p class="meta">Choose up to ${q.maxSelect}.</p>` : '');
    case 'likert':
      return likert(q);
    case 'text':
      return `<textarea rows="3" maxlength="${q.maxLength ?? 500}" placeholder="Type here (nothing is saved)"></textarea>`;
    case 'number':
      return `<input class="num" type="number" min="${q.min ?? 0}" max="${q.max ?? 1000000}" placeholder="${q.min ?? 0}–${q.max ?? ''}">`;
    case 'nested_multi':
      return nested(q);
    default:
      return '';
  }
}

function question(q) {
  const typeLabel = { single: 'Pick one', multi: 'Pick many', likert: q._labels ? 'Scale · direct question' : q.scale === 'likelihood' ? 'Scale · likelihood' : 'Scale · agreement', text: 'Free text', number: 'Number', nested_multi: 'Pick groups, then items' }[q.type];
  const variants = (q.textVariants ?? []).map((v) => `<li><span class="rule">${esc(rule(v.when))}</span> ${esc(v.text)}</li>`).join('');
  const hints = (q.hints ?? [])
    .map((h) => `<p class="hint"${h.when ? ` data-show="${jattr(h.when)}"` : ''}>${esc(h.text)}${h.when ? ` <span class="rule">${esc(rule(h.when))}</span>` : ''}</p>`)
    .join('');
  const objective = (q.objective ?? []).length ? `<span class="chip">Objective ${esc(q.objective.join(', '))}</span>` : '';
  const rewritten = q._was
    ? `<span class="chip new">${q._splitOf ? 'Split from ' + esc(q._splitOf) : 'Rewritten'}</span>`
    : '';
  const was = q._was ? `<details class="was"><summary>Original wording</summary><p>${esc(q._was)}${q._flip ? '<br><i>Scale runs the other way: 1 here matches agreeing with the original.</i>' : ''}</p></details>` : '';
  return `<fieldset class="q" id="q-${esc(q.code)}" data-code="${esc(q.code)}" data-step="${esc(q.stepId)}" data-search="${esc((q.code + ' ' + q.text).toLowerCase())}"${q.showWhen ? ` data-show="${jattr(q.showWhen)}"` : ''}>
  <legend><span class="no"></span><span class="code">${esc(q.code)}</span><span class="qt" data-base="${esc(q.text)}">${esc(q.text)}</span></legend>
  ${q.subtitle ? `<p class="sub">${para(q.subtitle)}</p>` : ''}
  <p class="meta"><span class="chip">${esc(typeLabel)}</span>${rewritten}${objective}${q.required === false ? '<span class="chip">Optional</span>' : ''}${q.showWhen ? `<span class="rule" title="Original rule for this question">shown when ${esc(rule(q.showWhen))}</span>` : ''}</p>
  ${hints}
  ${variants ? `<details class="var"><summary>Other wording for some respondents</summary><ul>${variants}</ul></details>` : ''}
  ${field(q)}
  ${was}
  ${q.attachForm ? `<p class="hint"${q.attachForm.when ? ` data-show="${jattr(q.attachForm.when)}"` : ''}>The real survey shows the interview contact form here (${esc(rule(q.attachForm.when))}).</p>` : ''}
</fieldset>`;
}

// ---- page layout: dev-preview/layout/layout.json regroups questions into shorter pages ---------
const layoutFile = path.join(root, 'dev-preview', 'layout', 'layout.json');
const layout = fs.existsSync(layoutFile) && !process.env.NO_LAYOUT ? JSON.parse(fs.readFileSync(layoutFile, 'utf8')) : inst.steps.map((s) => ({ step: s.id }));
questions.forEach((q) => { q.origStep = q.stepId; });
const stripRemoved = (arr) => arr.filter((c) => !removedCodes.has(c) || questions.some((q) => q.code === c));
const pageDefs = layout.map((p) => {
  const step = p.step ? inst.steps.find((s) => s.id === p.step) : null;
  return {
    id: p.step || p.key,
    title: p.title || step.title,
    subtitle: p.subtitle ?? (step ? step.subtitle : ''),
    variants: step ? (step.variants ?? []).filter((v) => v.title).map((v) => ({ when: v.when, title: v.title })) : [],
    sections: p.sections ? p.sections.map((x) => ({ ...x, codes: stripRemoved(x.codes) })).filter((x) => x.codes.length) : undefined,
    codes: p.sections ? p.sections.flatMap((x) => stripRemoved(x.codes)) : p.codes ? stripRemoved(p.codes) : questions.filter((q) => q.origStep === p.step).map((q) => q.code),
  };
});
{
  const seen = new Map();
  const byCode = new Map(questions.map((q) => [q.code, q]));
  pageDefs.forEach((p) => p.codes.forEach((c) => {
    if (!byCode.has(c)) throw new Error('layout: unknown code ' + c);
    if (seen.has(c)) throw new Error('layout: duplicate code ' + c);
    seen.set(c, p.id);
    byCode.get(c).stepId = p.id;
  }));
  const missing = questions.filter((q) => !seen.has(q.code)).map((q) => q.code);
  if (missing.length) throw new Error('layout: missing codes ' + missing.join(' '));
}
// step-level notes (no "after") go on the first page that holds a question of that step
const noteOwner = {};
pageDefs.forEach((p) => p.codes.forEach((c) => { const o = questions.find((q) => q.code === c).origStep; if (!noteOwner[o]) noteOwner[o] = p.id; }));

// ---- factor shared conditions into one page gate (behaviour-preserving) ---------------------
// A condition shared by EVERY question on a page moves to the page; the questions keep only what is left.
const flatAnd = (c) => (c && c.op === 'and' ? c.args.flatMap(flatAnd) : [c]);
const ck = (c) => JSON.stringify(c);
const gateStats = { pages: 0, removed: 0 };
if (!process.env.NO_GATES) {
  // a unit is a whole page, or one section of a merged page
  const units = pageDefs.flatMap((p) => (p.sections ? p.sections.map((x) => ({ holder: x, codes: x.codes })) : [{ holder: p, codes: p.codes }]));
  units.forEach((u) => {
    const qs = u.codes.map((c) => questions.find((q) => q.code === c));
    if (!qs.length || qs.some((q) => !q.showWhen)) return;
    const sets = qs.map((q) => flatAnd(q.showWhen));
    const seen = new Set();
    const common = sets[0].filter((c) => {
      const k = ck(c);
      if (seen.has(k)) return false;
      seen.add(k);
      return sets.every((st) => st.some((x) => ck(x) === k));
    });
    if (!common.length) return;
    u.holder.gate = common.length === 1 ? common[0] : { op: 'and', args: common };
    const drop = new Set(common.map(ck));
    qs.forEach((q, i) => {
      const rest = sets[i].filter((c) => !drop.has(ck(c)));
      gateStats.removed += sets[i].length - rest.length;
      q.gate = u.holder.gate;
      q.showWhen = rest.length === 0 ? undefined : rest.length === 1 ? rest[0] : { op: 'and', args: rest };
    });
    gateStats.pages++;
  });
}

// ---- EMIT_V4: write the real instrument (survey/instrumentV4.json) from the same pipeline -------
// Run: NO_GATES=1 EMIT_V4=1 node scripts/build-survey-preview.cjs   (gates stay off so every question keeps its full rule)
if (process.env.EMIT_V4) {
  if (!process.env.NO_GATES) throw new Error('EMIT_V4 needs NO_GATES=1');
  const firstOf = {}; // original code of a split question -> code of its first part
  const flipped = new Set();
  questions.forEach((q) => { if (q._alias) firstOf[q._alias] = q.code; if (q._flip) flipped.add(q.code); });
  const flipVal = (v) => (/^[1-5]$/.test(String(v)) ? (typeof v === 'number' ? 6 - v : String(6 - Number(v))) : v);
  const fixCond = (n) => {
    if (Array.isArray(n)) return n.map(fixCond);
    if (!n || typeof n !== 'object') return n;
    if (typeof n.op === 'string' && typeof n.q === 'string') {
      const target = firstOf[n.q] || n.q;
      let out = { ...n, q: target };
      if (flipped.has(target) && 'value' in n && ['eq', 'neq', 'in', 'notIn'].includes(n.op)) out = { ...out, value: Array.isArray(n.value) ? n.value.map(flipVal) : flipVal(n.value) };
      return out;
    }
    const o = {}; for (const k of Object.keys(n)) o[k] = fixCond(n[k]); return o;
  };
  const stepOf = (id) => inst.steps.find((x) => x.id === id);
  const outSteps = pageDefs.map((p) => {
    const first = questions.find((q) => q.code === p.codes[0]);
    const whole = layout.find((l) => (l.step || l.key) === p.id);
    const orig = whole && whole.step ? stepOf(whole.step) : stepOf(first.origStep);
    const notes = [];
    inst.steps.filter((st) => noteOwner[st.id] === p.id).forEach((st) => (st.notes || []).forEach((n) => { if (!n.after) notes.push(n); }));
    p.codes.forEach((c) => {
      const q = questions.find((x) => x.code === c);
      (stepOf(q.origStep).notes || []).forEach((n) => { if (n.after && (n.after === q.code || n.after === q._splitOf)) notes.push({ ...n, after: q.code }); });
    });
    const st = { id: p.id, title: p.title };
    if (p.subtitle) st.subtitle = p.subtitle;
    if (whole && whole.step && orig.variants && orig.variants.length) st.variants = fixCond(orig.variants);
    if (notes.length) st.notes = fixCond(notes);
    if (orig.showRequiredNote) st.showRequiredNote = true;
    if (orig.review) st.review = orig.review;
    return st;
  });
  const outQuestions = [];
  pageDefs.forEach((p) => p.codes.forEach((c) => {
    const q = questions.find((x) => x.code === c);
    const o = {};
    for (const k of Object.keys(q)) if (!k.startsWith('_') && !['origStep', 'gate'].includes(k)) o[k] = q[k];
    o.stepId = p.id;
    if (q._labels) { o.scaleLabels = q._labels; if (q._na) o.naLabel = q._na; }
    const sec = p.sections && p.sections.find((x) => x.codes[0] === c);
    if (sec) o.sectionTitle = sec.title;
    const oStep = stepOf(q.origStep), pStep = outSteps.find((x) => x.id === p.id);
    if (oStep.review && (!pStep.review || pStep.review.code !== oStep.review.code)) o.review = oStep.review;
    outQuestions.push(fixCond(o));
  }));
  const out = { version: 'v4', status: 'draft', title: 'ReCARES NAS survey v4 (shortened, screener-driven)', baseVersion: 'v3', steps: outSteps, questions: outQuestions };
  fs.writeFileSync(path.join(root, 'survey', 'instrumentV4.json'), JSON.stringify(out, null, 1));
  // reverse-coded list for v4: a rewrite whose scale runs the other way toggles the old status
  const { REVERSE_CODED } = require(path.join(root, 'survey/draftInstrumentV2.ts'));
  const oldRev = new Set(REVERSE_CODED);
  const reverse = [];
  questions.forEach((q) => {
    if (q.type !== 'likert') return;
    const base = q._splitOf || q.code;
    const r0 = oldRev.has(base);
    if (q._flip ? !r0 : r0) reverse.push(q.code);
  });
  fs.writeFileSync(path.join(root, 'survey', 'reverseCodedV4.json'), JSON.stringify(reverse));
  console.log('EMIT_V4: ' + outQuestions.length + ' questions, ' + outSteps.length + ' steps; flipped: ' + [...flipped].join(' '));
}

// ---- data the page needs to run the survey's rules -------------------------------------------
const data = {
  questions: questions.map((q) => ({
    code: q.code,
    type: q.type,
    alias: q._alias,
    flip: q._flip || undefined,
    exclusiveId: q.exclusiveId,
    alsoExclusiveIds: q.alsoExclusiveIds,
    showWhen: q.showWhen,
    gate: q.gate,
    variants: (q.textVariants ?? []).map((v) => ({ when: v.when, text: v.text })),
  })),
  steps: pageDefs.map((p) => ({ id: p.id, variants: p.variants })),
};

const total = questions.length;
if (process.env.DUMP_Q) {
  fs.mkdirSync(path.join(root, 'dev-preview', 'layout'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'dev-preview', 'layout', 'questions.json'),
    JSON.stringify(questions.map((q) => ({ code: q.code, step: q.stepId, type: q.type, text: q.text, rule: q.showWhen ? rule(q.showWhen) : null, objective: q.objective })), null, 1),
  );
}
const pages = pageDefs.map((page, i) => {
  const qs = page.codes.map((c) => questions.find((q) => q.code === c));
  const notes = inst.steps
    .filter((st) => noteOwner[st.id] === page.id)
    .flatMap((st) => st.notes ?? [])
    .filter((n) => !n.after)
    .map((n) => `<div class="stepnote"${n.when ? ` data-show="${jattr(n.when)}"` : ''}>${para(n.text)}${n.when ? ` <span class="rule">${esc(rule(n.when))}</span>` : ''}</div>`)
    .join('');
  const body = qs
    .map((q) => {
      const st = inst.steps.find((x) => x.id === q.origStep);
      const after = (st.notes ?? [])
        .filter((n) => n.after && (n.after === q.code || n.after === q._splitOf))
        .map((n) => `<div class="stepnote"${n.when ? ` data-show="${jattr(n.when)}"` : ''}>${para(n.text)}</div>`)
        .join('');
      const sec = page.sections && page.sections.find((x) => x.codes[0] === q.code);
      return (sec ? `<h3 class="secthead">${esc(sec.title)}${sec.gate ? ` <span class="rule" title="Shared rule for this section">section shown when ${esc(rule(sec.gate))}</span>` : ''}</h3>` : '') + question(q) + after;
    })
    .join('');
  return `<section class="page" id="p${i + 1}" data-step="${esc(page.id)}">
  <header><p class="pg">Page <span class="pn">${i + 1}</span> of <span class="pt">${pageDefs.length}</span></p><h2 data-base="${esc(page.title)}">${esc(page.title)}</h2>${page.subtitle ? `<p class="sub">${para(page.subtitle)}</p>` : ''}</header>
  ${page.gate ? `<p class="meta"><span class="rule" title="Shared rule for every question on this page">whole page shown when ${esc(rule(page.gate))}</span></p>` : ''}
  ${notes}${body || '<p class="meta">No questions on this page.</p>'}
</section>`;
});

const toc = pageDefs.map((p, i) => `<a href="#p${i + 1}" data-p="p${i + 1}"><span>${i + 1}</span>${esc(p.title)}</a>`).join('');
const rewrittenCount = questions.filter((q) => q._was).length;

const clientJs = `
(function(){
var DATA=JSON.parse(document.getElementById('data').textContent);
var d=document,body=d.body,rulesOn=true;
function same(a,b){return a!=null&&typeof a!=='object'&&String(a)===String(b)}
function isAns(v){if(v==null||v===''||v==='not_shown'||v===99)return false;if(Array.isArray(v))return v.length>0;return true}
function ev(c,a){if(!c)return true;switch(c.op){
case'eq':return same(a[c.q],c.value);case'neq':return !same(a[c.q],c.value);
case'in':return c.value.some(function(v){return same(a[c.q],v)});case'notIn':return !c.value.some(function(v){return same(a[c.q],v)});
case'includes':return Array.isArray(a[c.q])&&a[c.q].indexOf(c.value)>=0;case'notIncludes':return !(Array.isArray(a[c.q])&&a[c.q].indexOf(c.value)>=0);
case'answered':return isAns(a[c.q]);case'unanswered':return !isAns(a[c.q]);
case'and':return c.args.every(function(x){return ev(x,a)});case'or':return c.args.some(function(x){return ev(x,a)});
default:return true}}
var byCode={};DATA.questions.forEach(function(q){byCode[q.code]=q});
var els={};d.querySelectorAll('.q').forEach(function(e){els[e.dataset.code]=e});
function read(q,el){
 if(q.type==='single'||q.type==='likert'){var c=el.querySelector('input:checked');if(!c)return undefined;var v=c.value;if(q.type==='likert'&&q.flip&&/^[1-5]$/.test(v))v=String(6-Number(v));return v}
 if(q.type==='multi'){var arr=[].map.call(el.querySelectorAll('input:checked'),function(i){return i.value});return arr.length?arr:undefined}
 if(q.type==='nested_multi'){var s=[].map.call(el.querySelectorAll('summary input:checked, :scope > .opt input:checked'),function(i){return i.value});return s.length?s:undefined}
 var f=el.querySelector('textarea,input.num');return f&&f.value!==''?f.value:undefined}
function clear(el){el.querySelectorAll('input').forEach(function(i){i.checked=false;if(i.type==='number')i.value=''});el.querySelectorAll('textarea').forEach(function(t){t.value=''})}
function refresh(){
 // order-independent: start from every typed answer, then repeatedly keep only answers of questions that are shown
 var a={},vis={};
 DATA.questions.forEach(function(q){var v=read(q,els[q.code]);if(v!==undefined){a[q.code]=v;if(q.alias)a[q.alias]=v}});
 for(var pass=0;pass<10;pass++){
  var shown={};DATA.questions.forEach(function(q){shown[q.code]=!rulesOn||(ev(q.gate,a)&&ev(q.showWhen,a))});
  var na={};DATA.questions.forEach(function(q){if(!shown[q.code])return;var v=read(q,els[q.code]);if(v!==undefined){na[q.code]=v;if(q.alias)na[q.alias]=v}});
  var done=JSON.stringify(na)===JSON.stringify(a);a=na;vis=shown;if(done)break;
 }
 DATA.questions.forEach(function(q){if(!vis[q.code])clear(els[q.code])});
 DATA.questions.forEach(function(q){
  var el=els[q.code];var show=vis[q.code];el.classList.toggle('hide',!show);
  if(!show)return;
  var hit=null;for(var i=0;i<q.variants.length;i++){if(ev(q.variants[i].when,a)){hit=q.variants[i];break}}
  var qt=el.querySelector('.qt');qt.textContent=hit?hit.text:qt.dataset.base;
  el.querySelectorAll('[data-show]').forEach(function(o){var ok=!rulesOn||ev(JSON.parse(o.dataset.show),a);o.classList.toggle('hide',!ok);if(!ok){var i=o.querySelector('input');if(i&&i.checked){i.checked=false}}});
 });
 d.querySelectorAll('.secthead').forEach(function(h){var n=h.nextElementSibling,any=false;while(n&&!n.classList.contains('secthead')){if(n.classList.contains('q')&&!n.classList.contains('hide')){any=true;break}n=n.nextElementSibling}h.classList.toggle('hide',!any)});
 d.querySelectorAll('.page>[data-show]:not(.q)').forEach(function(o){o.classList.toggle('hide',rulesOn&&!ev(JSON.parse(o.dataset.show),a))});
 var shown=0,pagesShown=0,pages=[].slice.call(d.querySelectorAll('.page[data-step]'));
 var any=pages.map(function(p){return p.querySelector('.q:not(.hide)')});
 var totalPages=any.filter(Boolean).length;
 pages.forEach(function(p,idx){
  var has=!!any[idx];p.classList.toggle('hide',!has);
  var link=d.querySelector('nav a[data-p="'+p.id+'"]');if(link)link.classList.toggle('hide',!has);
  if(!has)return;pagesShown++;
  p.querySelector('.pn').textContent=pagesShown;p.querySelector('.pt').textContent=totalPages;
  var step=DATA.steps.filter(function(s){return s.id===p.dataset.step})[0];var h=p.querySelector('h2');var t=h.dataset.base;
  if(step)for(var i=0;i<step.variants.length;i++){if(ev(step.variants[i].when,a)){t=step.variants[i].title;break}}
  h.textContent=t;
  var n=0;p.querySelectorAll('.q:not(.hide)').forEach(function(q){n++;shown++;q.querySelector('.no').textContent=shown});
 });
 d.getElementById('count').textContent=shown+' of ${total} questions shown · '+pagesShown+' of ${pageDefs.length} pages';
 applySearch();
}
function applySearch(){var v=d.getElementById('f').value.trim().toLowerCase();if(!v){d.querySelectorAll('.q.nf').forEach(function(q){q.classList.remove('nf')});return}
 d.querySelectorAll('.q').forEach(function(q){q.classList.toggle('nf',q.dataset.search.indexOf(v)<0)})}
d.addEventListener('change',function(e){
 var q=e.target.closest&&e.target.closest('.q');
 var qd=q&&byCode[q.dataset.code];
 if(qd&&e.target.type==='checkbox'&&qd.exclusiveId&&e.target.checked){var ex=[qd.exclusiveId].concat(qd.alsoExclusiveIds||[]),mine=ex.indexOf(e.target.value)>=0;
  q.querySelectorAll('input:checked').forEach(function(i){if(i!==e.target&&(mine||ex.indexOf(i.value)>=0))i.checked=false})}
 refresh()});
d.addEventListener('input',function(e){if(e.target.matches('textarea,input.num'))refresh()});
d.getElementById('f').oninput=applySearch;
d.getElementById('t').onclick=function(){var r=d.documentElement;r.dataset.theme=r.dataset.theme==='light'?'dark':'light'};
d.getElementById('r').onclick=function(){d.querySelectorAll('input').forEach(function(e){if(e.type==='checkbox'||e.type==='radio')e.checked=false;else if(e.id!=='f')e.value=''});d.querySelectorAll('textarea').forEach(function(t){t.value=''});refresh()};
d.getElementById('k').onclick=function(){rulesOn=!rulesOn;this.textContent='Survey rules: '+(rulesOn?'ON':'OFF (showing all)');this.setAttribute('aria-pressed',String(rulesOn));refresh()};
d.getElementById('u').onclick=function(){scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})};
var links=[].slice.call(d.querySelectorAll('nav a'));
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){links.forEach(function(a){a.classList.toggle('on',a.dataset.p===e.target.id)})}})},{rootMargin:'-20% 0px -70% 0px'});d.querySelectorAll('.page[id]').forEach(function(p){io.observe(p)})}
refresh();
})();`;

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:;">
<title>Survey preview (dev only)</title>
<style>
:root{--bg:#0c0c0c;--panel:#161616;--line:#2c2c2c;--text:#ececec;--soft:#a9a9a9;--accent:#86d3a3;--warm:#f0883e;color-scheme:dark}
:root[data-theme=light]{--bg:#f6f5f1;--panel:#fff;--line:#d9d6cc;--text:#1c1c1c;--soft:#5f5f5f;--accent:#1d6b43;--warm:#b4541a;color-scheme:light}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
.bar{position:sticky;top:0;z-index:5;background:var(--warm);color:#111;padding:8px 16px;font-size:14px;font-weight:600;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
:root[data-theme=light] .bar{color:#fff}.bar .sp{flex:1}.bar button,.bar input{font:inherit;font-size:14px;min-height:36px;border-radius:8px;border:1px solid #0003;padding:0 12px;background:#fff;color:#111}
.wrap{display:grid;grid-template-columns:280px minmax(0,1fr);gap:24px;max-width:1180px;margin:0 auto;padding:20px 16px 80px}
nav{position:sticky;top:64px;align-self:start;max-height:calc(100vh - 80px);overflow:auto;border:1px solid var(--line);border-radius:12px;background:var(--panel);padding:8px}
nav a{display:flex;gap:8px;padding:8px;border-radius:8px;color:var(--soft);text-decoration:none;font-size:14px;line-height:1.3;min-height:36px;align-items:center}
nav a span{min-width:22px;color:var(--accent);font-weight:700}nav a:hover,nav a.on{background:#ffffff12;color:var(--text)}
.page{border:1px solid var(--line);background:var(--panel);border-radius:16px;padding:20px;margin:0 0 20px;scroll-margin-top:60px}
.pg{margin:0;color:var(--soft);font-size:12px;letter-spacing:.08em;text-transform:uppercase}h2{margin:2px 0 8px;font-size:24px;line-height:1.2;color:var(--accent);text-wrap:balance}
.sub{margin:4px 0 10px;color:var(--soft)}.stepnote{margin:10px 0;padding:10px 12px;border-left:3px solid var(--accent);background:#ffffff0a;border-radius:6px;font-size:14px}
.q{border:1px solid var(--line);border-radius:12px;margin:14px 0;padding:14px 14px 12px;background:#ffffff06;min-width:0}
legend{padding:0 6px;font-weight:650;font-size:16px;max-width:100%}.no{display:inline-block;min-width:28px;color:var(--soft);font-weight:500;font-size:13px}.code{display:inline-block;margin-right:8px;padding:1px 7px;border-radius:6px;background:var(--accent);color:#06130b;font-size:12px;font-weight:700}
:root[data-theme=light] .code{color:#fff}
.meta{margin:6px 0;display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12px;color:var(--soft)}.chip{border:1px solid var(--line);border-radius:999px;padding:1px 9px}.chip.new{border-color:var(--accent);color:var(--accent)}
.rule{display:inline-block;font-size:12px;color:var(--warm);background:#f0883e1a;border-radius:6px;padding:1px 7px;margin-left:4px}.hint{margin:6px 0;font-size:14px;color:var(--soft)}
.opts{display:grid;gap:6px;margin-top:8px}.cols2{grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}.opt{display:flex;gap:10px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;cursor:pointer;min-height:44px;align-items:flex-start}.opt.wide{grid-column:1/-1}
.opt:has(input:checked){border-color:var(--accent);background:#86d3a31a}.opt input{margin-top:4px;accent-color:var(--accent);width:18px;height:18px;flex:none}.opt small{display:block;color:var(--soft);font-size:13px}.opt .note{color:var(--accent)}
.grp{margin:10px 0 0;font-size:12px;font-weight:700;color:var(--soft);text-transform:uppercase;letter-spacing:.08em}
.likert{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:6px;margin-top:8px}.lk{border:1px solid var(--line);border-radius:10px;padding:8px 4px;text-align:center;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;min-height:64px}
.lk input{accent-color:var(--accent);width:18px;height:18px}.lk span{font-weight:700}.lk small{font-size:12px;color:var(--soft);line-height:1.2}.lk:has(input:checked){border-color:var(--accent);background:#86d3a31a}
textarea,.num{width:100%;margin-top:8px;border:1px solid var(--line);border-radius:10px;background:transparent;color:var(--text);font:inherit;padding:10px}.num{max-width:220px}
.cat{border:1px solid var(--line);border-radius:10px;margin:8px 0;padding:8px 10px}.cat summary{cursor:pointer;min-height:36px;display:flex;align-items:center;font-weight:600}
.var,.was{margin:6px 0;font-size:13px;color:var(--soft)}.var summary,.was summary{cursor:pointer}.var li{margin:4px 0}.was p{margin:4px 0}
.secthead{margin:22px 0 4px;padding-top:12px;border-top:1px solid var(--line);font-size:15px;color:var(--soft);font-weight:650;letter-spacing:.01em}.hide,.nf{display:none!important}.top{position:fixed;right:16px;bottom:16px;width:44px;height:44px;border-radius:999px;border:1px solid var(--line);background:var(--panel);color:var(--text);font-size:18px;cursor:pointer}
@media(max-width:860px){.wrap{grid-template-columns:1fr}nav{position:static;max-height:240px}.bar{position:static}}
@media print{.bar,nav,.top{display:none}.wrap{display:block}.page{break-inside:avoid-page}}
</style></head><body>
<div class="bar"><span>DEV ONLY · nothing is saved</span><span id="count"></span><span class="sp"></span>
<button id="k" type="button" aria-pressed="true">Survey rules: ON</button>
<input id="f" type="search" placeholder="Find a question or code" aria-label="Find a question or code"><button id="t" type="button">Light / dark</button><button id="r" type="button">Clear answers</button></div>
<div class="wrap"><nav aria-label="Pages">${toc}</nav><main>
<section class="page" style="margin-bottom:20px"><p class="pg">Built-in draft · ${total} questions · ${pageDefs.length} pages</p><h2>Try the survey, page by page</h2>
<p class="sub">Questions, answers and pages appear only when your earlier answers allow them, as in the real survey. Required answers are not enforced. Use “Survey rules” to switch the rules off and see everything. Orange tags show the original rule. <b>${rewrittenCount}</b> questions use PREVIEW-ONLY rewrites (green “Rewritten” or “Split” tag, original wording underneath); the live survey is unchanged. Reloading clears every answer. Generated ${new Date().toISOString().slice(0, 10)}.</p></section>
${pages.join('\n')}
</main></div><button class="top" id="u" type="button" aria-label="Back to top">↑</button>
<script type="application/json" id="data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script>${clientJs}</script></body></html>`;

const outDir = path.join(root, 'dev-preview');
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, 'survey-preview.html');
fs.writeFileSync(out, html);
console.log(`Page gates: ${gateStats.pages} pages or sections, ${gateStats.removed} repeated conditions moved to the page`);
console.log(`Wrote ${out} (${(html.length / 1024).toFixed(0)} KB, ${total} questions incl. splits, ${pageDefs.length} pages; rewrites: ${JSON.stringify(stats)})`);
