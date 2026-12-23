// Run with: npm run test:rules (Firestore emulator, project demo-recares).
import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, Timestamp, updateDoc, writeBatch, runTransaction, query, where, orderBy, limit,
} from 'firebase/firestore';

register('../../scripts/ts-alias-hooks.mjs', import.meta.url);
const model = await import('../../survey/model.ts');
const { ADDRESS_OPTIONS } = await import('../../lib/interviewAddress.ts');
const schedule = await import('../../survey/interviewSchedule.ts');
const instrument = JSON.parse(fs.readFileSync(new URL('../../survey/instrumentV4.json', import.meta.url), 'utf8'));

const PROJECT = 'demo-recares';
const RULES = fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8');
let env;

before(async () => {
  env = await initializeTestEnvironment({ projectId: PROJECT, firestore: { rules: RULES } });
});
after(async () => env?.cleanup());

const seed = (path, data) =>
  env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), path), data));
const anon = () => env.unauthenticatedContext().firestore();
const as = (uid, token = {}) => env.authenticatedContext(uid, token).firestore();

beforeEach(async () => {
  await env.clearFirestore();
  await seed('admins/super', { email: 'super@x.com', role: 'superadmin', status: 'active' });
  await seed('admins/prop', { email: 'prop@x.com', role: 'admin', status: 'active', permissions: {} });
  await seed('admins/adv', { email: 'adv@x.com', role: 'adviser', status: 'active', permissions: {} });
});

// ---------------------------------------------------------------- realistic answers

/** Answer every visible question as fully as possible, including follow-up keys. */
function walkAnswers() {
  let answers = {};
  for (let pass = 0; pass < 3; pass += 1) {
    for (const q of instrument.questions) {
      if (!model.questionVisible(q, answers)) continue;
      const options = model.visibleOptions(q, answers);
      let value;
      if (q.type === 'single') {
        const preferred = { A1: 5, A10: 'i_do', A11: 'walk_in', A13: 'yes', A4: 'yes' }[q.code];
        value = preferred ?? (q.numericValues ? Number(options[0].id) : String(options[0].id));
      } else if (q.type === 'likert') value = 4;
      else if (q.type === 'number') value = q.min ?? 1;
      else if (q.type === 'text') value = 'x'.repeat(q.maxLength ?? 200);
      else {
        const ids = (q.type === 'nested_multi' ? (q.categories ?? []) : options)
          .map((o) => o.id).filter((id) => id !== q.exclusiveId);
        value = ids.slice(0, q.maxSelect ?? ids.length);
        if (q.type === 'nested_multi') {
          answers[`${q.code}Details`] = Object.fromEntries(
            (q.categories ?? []).flatMap((c) => [[c.id, [...c.items, 'Other']], [`${c.id}_other`, 'other text']]),
          );
          value = [...value, 'other'];
          answers[`${q.code}_other`] = 'other text';
        }
      }
      answers = model.normalizeAnswers(instrument, { ...answers, [q.code]: value });
    }
  }
  return JSON.parse(JSON.stringify(answers));
}
const FULL = walkAnswers();

/** The document components/survey/SurveyFlow.tsx builds, as written by submitNeedsAssessment. */
const response = (over = {}) => ({
  responseId: 'r1',
  submittedDate: '2026-12-19',
  status: 'complete',
  lastStepReached: instrument.steps.length,
  deviceClass: 'phone',
  answers: { A1: 1, A10: 'i_do' },
  instrumentVersion: 'v4',
  consentGiven: true,
  consentNoticeVersion: '2026-12-19',
  ...over,
});
const without = (obj, ...keys) =>
  Object.fromEntries(Object.entries(obj).filter(([k]) => !keys.includes(k)));
const manyKeys = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`k${i}`, 1]));

describe('rules file', () => {
  it('compiles with no errors or warnings', async () => {
    const res = await fetch(
      `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJECT}:securityRules`,
      { method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: RULES }] } }) },
    );
    const body = await res.json();
    assert.equal(res.status, 200, JSON.stringify(body));
    assert.deepEqual(body.issues ?? [], []);
  });
});

describe('needsAssessmentResponses', () => {
  const put = (data, id = 'r1', db = anon()) => setDoc(doc(db, 'needsAssessmentResponses', id), data);

  it('accepts the current client payload', () => assertSucceeds(put(response())));
  it('accepts a full walk of instrument v4', async (t) => {
    t.diagnostic(`full walk answer keys: ${Object.keys(FULL).length}`);
    assert.ok(Object.keys(FULL).length > 150, 'walk is too small');
    await assertSucceeds(put(response({ answers: FULL, deviceClass: 'computer' })));
  });
  it('accepts every question code plus follow-up keys at once', () => {
    const answers = {};
    for (const q of instrument.questions) {
      answers[q.code] = 1;
      if (q.type === 'nested_multi') answers[`${q.code}Details`] = answers[`${q.code}_other`] = 1;
    }
    return assertSucceeds(put(response({ answers })));
  });
  it('accepts a cached client without consent fields', () =>
    assertSucceeds(put(without(response(), 'consentGiven', 'consentNoticeVersion'))));
  it('accepts a fallback id, empty answers and partial status', () =>
    assertSucceeds(put(response({ responseId: 'r-1760000000000-a1b2c3', answers: {}, status: 'partial' }), 'r-1760000000000-a1b2c3')));

  const bad = {
    'extra field': response({ extra: 1 }),
    'demoSeed field': response({ demoSeed: true }),
    'id mismatch': response({ responseId: 'other' }),
    'timestamp date': response({ submittedDate: Timestamp.now() }),
    'bad date text': response({ submittedDate: '19/12/2026' }),
    'long date': response({ submittedDate: '2026-12-19T00:00:00Z' }),
    'bad status': response({ status: 'done' }),
    'negative step': response({ lastStepReached: -1 }),
    'huge step': response({ lastStepReached: 10000 }),
    'string step': response({ lastStepReached: '3' }),
    'float step': response({ lastStepReached: 1.5 }),
    'bad device': response({ deviceClass: 'tablet' }),
    'answers not a map': response({ answers: ['a'] }),
    'answers string': response({ answers: 'x'.repeat(5000) }),
    'huge answers map': response({ answers: manyKeys(501) }),
    'long version': response({ instrumentVersion: 'v'.repeat(41) }),
    'numeric version': response({ instrumentVersion: 4 }),
    'consent false': response({ consentGiven: false }),
    'consent string': response({ consentGiven: 'yes' }),
    'long notice version': response({ consentNoticeVersion: 'v'.repeat(41) }),
    'numeric notice version': response({ consentNoticeVersion: 1 }),
  };
  for (const [name, data] of Object.entries(bad)) {
    it(`rejects ${name}`, () => assertFails(put(data)));
  }
  for (const key of ['responseId', 'submittedDate', 'status', 'lastStepReached', 'deviceClass', 'answers', 'instrumentVersion']) {
    it(`rejects missing ${key}`, () => assertFails(put(without(response(), key))));
  }

  it('respects the survey window', async () => {
    await seed('appConfig/survey', { status: 'closed' });
    await assertFails(put(response()));
    await seed('appConfig/survey', { status: 'open', opensAt: null, closesAt: null });
    await assertSucceeds(put(response()));
  });
  it('blocks anonymous read, list, overwrite and delete', async () => {
    await seed('needsAssessmentResponses/r1', response());
    await assertFails(getDoc(doc(anon(), 'needsAssessmentResponses/r1')));
    await assertFails(getDocs(collection(anon(), 'needsAssessmentResponses')));
    await assertFails(put(response()));
    await assertFails(deleteDoc(doc(anon(), 'needsAssessmentResponses/r1')));
  });
  it('keeps proponent read and delete, and refuses edits', async () => {
    await seed('needsAssessmentResponses/r1', response({ demoSeed: true }));
    await assertSucceeds(getDocs(collection(as('prop'), 'needsAssessmentResponses')));
    await assertFails(updateDoc(doc(as('prop'), 'needsAssessmentResponses/r1'), { status: 'partial' }));
    await assertFails(deleteDoc(doc(as('adv'), 'needsAssessmentResponses/r1')));
    await assertSucceeds(deleteDoc(doc(as('prop'), 'needsAssessmentResponses/r1')));
  });
});

describe('interviewInterest', () => {
  /** As submitInterviewInvitation writes it, built with the form's own helpers. */
  const invite = (over = {}, hour = '6', meridiem = 'PM') => {
    const clock = schedule.to24Hour(hour, '30', meridiem);
    const date = schedule.tomorrowIso();
    return {
      email: 'resident@example.com',
      interviewFormat: 'Online',
      preferredDate: date,
      preferredClock: clock,
      preferredDays: [schedule.weekdayOf(date)],
      preferredTime: schedule.partOfDay(clock),
      contactStatus: 'not_contacted',
      submittedAt: serverTimestamp(),
      ...over,
    };
  };
  const add = (data) => addDoc(collection(anon(), 'interviewInterest'), data);

  it('accepts the payload without addressAs', () => assertSucceeds(add(invite())));
  for (const addressAs of ADDRESS_OPTIONS) {
    it(`accepts addressAs ${addressAs}`, () => assertSucceeds(add(invite({ addressAs }))));
  }
  it('accepts the name the form sends', () => assertSucceeds(add(invite({ preferredName: 'Maria' }))));
  it('accepts morning, afternoon, face-to-face and preferredTimeOther', async () => {
    await assertSucceeds(add(invite({ interviewFormat: 'Face-to-face' }, '8', 'AM')));
    await assertSucceeds(add(invite({}, '12', 'PM')));
    await assertSucceeds(add(invite({ preferredTime: 'Other', preferredTimeOther: 'after work' })));
  });

  const bad = {
    'extra field': { extra: 1 },
    notes: { notes: [] },
    confirmedDateTime: { confirmedDateTime: '2026-12-20T00:00:00Z' },
    'contacted status': { contactStatus: 'confirmed' },
    'client timestamp': { submittedAt: Timestamp.fromMillis(0) },
    'bad email': { email: 'nope' },
    'huge email': { email: `${'a'.repeat(300)}@x.com` },
    'numeric email': { email: 5 },
    'bad format': { interviewFormat: 'Phone' },
    'bad date': { preferredDate: 'tomorrow' },
    'bad clock': { preferredClock: '25:00' },
    'days not a list': { preferredDays: 'Monday' },
    'empty days': { preferredDays: [] },
    'unknown day': { preferredDays: ['x'.repeat(1000)] },
    'too many days': { preferredDays: Array(8).fill('Monday') },
    'bad part of day': { preferredTime: 'Night' },
    'huge time other': { preferredTimeOther: 'x'.repeat(201) },
    'bad addressAs': { addressAs: 'Lord' },
    'huge preferredName': { preferredName: 'x'.repeat(81) },
  };
  for (const [name, over] of Object.entries(bad)) {
    it(`rejects ${name}`, () => assertFails(add(invite(over))));
  }
  for (const key of ['email', 'interviewFormat', 'preferredDate', 'preferredClock', 'preferredDays', 'preferredTime', 'contactStatus', 'submittedAt']) {
    it(`rejects missing ${key}`, () => assertFails(add(without(invite(), key))));
  }

  it('blocks anonymous read and keeps the admin outreach flow', async () => {
    await seed('interviewInterest/i1', invite({ submittedAt: Timestamp.now() }));
    await assertFails(getDoc(doc(anon(), 'interviewInterest/i1')));
    await assertFails(getDocs(collection(anon(), 'interviewInterest')));
    await assertFails(updateDoc(doc(anon(), 'interviewInterest/i1'), { contactStatus: 'withdrawn' }));
    await seed('admins/prop', {
      email: 'prop@x.com', role: 'admin', status: 'active',
      permissions: { responsesDashboard: true, interviewInvites: true },
    });
    const ref = doc(as('prop'), 'interviewInterest/i1');
    await assertSucceeds(getDoc(ref));
    await assertSucceeds(updateDoc(ref, { contactStatus: 'confirmed', confirmedDateTime: new Date().toISOString() }));
    await assertSucceeds(updateDoc(ref, { notes: [{ id: 'n1', text: 'Emailed', at: new Date().toISOString(), byUid: 'prop', byName: 'Team' }] }));
    await assertSucceeds(deleteDoc(ref));
  });
});

for (const col of ['responses', 'interview_contacts']) {
  describe(col, () => {
    it('rejects every create, including by admins', async () => {
      await assertFails(addDoc(collection(anon(), col), { a: 1 }));
      await assertFails(addDoc(collection(as('super'), col), { a: 1 }));
    });
    it('blocks anonymous access and edits, keeps superadmin read and delete', async () => {
      await seed(`${col}/d1`, { a: 1 });
      await assertFails(getDoc(doc(anon(), col, 'd1')));
      await assertFails(updateDoc(doc(anon(), col, 'd1'), { a: 2 }));
      await assertFails(deleteDoc(doc(anon(), col, 'd1')));
      await assertFails(getDoc(doc(as('adv'), col, 'd1')));
      await assertFails(updateDoc(doc(as('super'), col, 'd1'), { a: 2 }));
      await assertSucceeds(getDoc(doc(as('super'), col, 'd1')));
      await assertSucceeds(deleteDoc(doc(as('super'), col, 'd1')));
    });
  });
}

describe('admins: claiming a role by email', () => {
  const email = 'new@x.com';
  const token = (verified) => ({
    email,
    ...(verified === undefined ? {} : { email_verified: verified }),
    firebase: { sign_in_provider: 'password' },
  });
  const fromInvite = () => ({
    fullName: 'New Person', email, requestedRole: 'Adviser', role: 'adviser', status: 'active',
    permissions: {}, createdAt: serverTimestamp(), approvedAt: serverTimestamp(), approvedBy: 'super', inviteId: 'inv1',
  });
  const linked = () => ({
    fullName: 'New Person', email, requestedRole: 'Proponent', role: 'admin', status: 'active',
    permissions: {}, createdAt: serverTimestamp(), approvedAt: serverTimestamp(), approvedBy: 'old', linkedFromDocumentId: 'old',
  });
  // writeActiveFromInvite batches the claim with the "used" mark; the relink is a single set.
  const create = (data, verified) => {
    const db = as('newUid', token(verified));
    if (!data.inviteId) return setDoc(doc(db, 'admins/newUid'), data);
    const batch = writeBatch(db);
    batch.set(doc(db, 'admins/newUid'), data);
    batch.update(doc(db, 'invites', data.inviteId), { used: true, usedAt: serverTimestamp() });
    return batch.commit();
  };

  for (const [name, data, prep] of [
    ['invite', fromInvite, () => seed('invites/inv1', { email, role: 'adviser', used: false })],
    ['relink', linked, () => seed('admins/old', { email, role: 'admin', status: 'active' })],
  ]) {
    it(`${name}: verified succeeds`, async () => {
      await prep();
      await assertSucceeds(create(data(), true));
    });
    it(`${name}: unverified or missing claim fails`, async () => {
      await prep();
      await assertFails(create(data(), false));
      await assertFails(create(data(), undefined));
    });
  }
  it('pending signup does not need a verified email', () =>
    assertSucceeds(create({
      fullName: 'New Person', email, requestedRole: 'Proponent', role: null, status: 'pending',
      permissions: {}, createdAt: serverTimestamp(),
    }, false)));
  it('unverified existing superadmin keeps access', async () => {
    const db = as('super', { email: 'super@x.com', email_verified: false, firebase: { sign_in_provider: 'password' } });
    await assertSucceeds(getDocs(collection(db, 'needsAssessmentResponses')));
    await assertSucceeds(setDoc(doc(db, 'invites/inv2'), { email, role: 'admin', used: false }));
    await assertSucceeds(updateDoc(doc(db, 'admins/adv'), { status: 'removed' }));
  });
});

// ---------------------------------------------------------------- hardening

const who = (email, verified = true) => ({
  email, email_verified: verified, firebase: { sign_in_provider: 'password' },
});

describe('invites: claim and "used" mark', () => {
  const email = 'new@x.com';
  const perms = { findingNotes: true, signInGoogle: false };
  const profile = (over = {}) => ({
    fullName: 'New', email, requestedRole: 'adviser', role: 'adviser', status: 'active', permissions: perms,
    createdAt: serverTimestamp(), approvedAt: serverTimestamp(), approvedBy: 'super', inviteId: 'inv1', ...over,
  });
  const claim = (data, { mark = true, verified = true } = {}) => {
    const db = as('newUid', who(email, verified));
    const batch = writeBatch(db);
    batch.set(doc(db, 'admins/newUid'), data);
    if (mark) batch.update(doc(db, 'invites/inv1'), { used: true, usedAt: serverTimestamp() });
    return batch.commit();
  };
  beforeEach(() => seed('invites/inv1', { email, role: 'adviser', permissions: perms, used: false }));

  it('an unverified invitee can read and query the invite but not burn it', async () => {
    const db = as('squatter', who(email, false));
    await assertSucceeds(getDoc(doc(db, 'invites/inv1')));
    await assertSucceeds(getDocs(query(collection(db, 'invites'), where('email', '==', email), where('used', '==', false))));
    await assertFails(updateDoc(doc(db, 'invites/inv1'), { used: true, usedAt: serverTimestamp() }));
    await assertFails(deleteDoc(doc(db, 'invites/inv1')));
  });
  it('a verified invitee can claim in one batch', () => assertSucceeds(claim(profile())));
  it('rejects different permissions, extra fields, or leaving the invite open', async () => {
    await assertFails(claim(profile({ permissions: {} })));
    await assertFails(claim(profile({ permissions: { ...perms, signInGoogle: true } })));
    await assertFails(claim(profile({ linkedFromDocumentId: 'super' })));
    await assertFails(claim(profile({ role: 'superadmin' })));
    await assertFails(claim(profile(), { mark: false }));
  });
  it('an invite without a permissions map is claimed with {}', async () => {
    await seed('invites/inv1', { email, role: 'adviser', used: false });
    await assertSucceeds(claim(profile({ permissions: {} })));
  });
});

describe('admins: relink keeps restrictions', () => {
  const email = 'old@x.com';
  const db = (verified = true) => as('newUid', who(email, verified));
  const link = (role, permissions, over = {}) => setDoc(doc(db(), 'admins/newUid'), {
    fullName: 'Old', email, requestedRole: 'Proponent', role, status: 'active', permissions,
    createdAt: serverTimestamp(), approvedAt: serverTimestamp(), approvedBy: 'old', linkedFromDocumentId: 'old', ...over,
  });
  const source = (role, permissions) =>
    seed('admins/old', { email, role, status: 'active', ...(permissions ? { permissions } : {}) });
  const restricted = { responsesDashboard: true, responsesDelete: false, signInPassword: true, signInGoogle: false };

  it('copies the source map exactly and cannot drop or add a key', async () => {
    await source('admin', restricted);
    await assertFails(link('admin', {}));
    await assertFails(link('admin', { responsesDashboard: true }));
    await assertFails(link('admin', { ...restricted, responsesDelete: true }));
    await assertFails(link('admin', { responsesDashboard: true, interviewInvites: false, findingNotes: true }));
    await assertFails(link('admin', restricted, { summaryWidgets: [] }));
    await assertSucceeds(link('admin', restricted));
  });
  for (const [role, defaults] of [
    ['admin', { responsesDashboard: true, interviewInvites: false, findingNotes: true }],
    ['adviser', { responsesDashboard: false, interviewInvites: false, findingNotes: true }],
    ['superadmin', {}],
  ]) {
    for (const [label, stored] of [['no', null], ['an empty', {}]]) {
      it(`${role} source with ${label} permissions map takes what mapAdminDoc fills in`, async () => {
        await source(role, stored);
        await assertFails(link(role, { ...defaults, interviewInvites: true }));
        await assertSucceeds(link(role, defaults));
      });
    }
  }
  it('lets the new profile retire its source copy, and only that', async () => {
    await source('admin', restricted);
    await seed('admins/twin', { email, role: 'admin', status: 'active' });
    const retire = (id, from = db()) => updateDoc(doc(from, 'admins', id), {
      status: 'removed', removedAt: serverTimestamp(), removedBy: 'newUid', supersededByUid: 'newUid',
    });
    await assertFails(retire('old'));
    await assertSucceeds(link('admin', restricted));
    await assertFails(retire('twin'));
    await assertFails(retire('old', db(false)));
    await assertFails(updateDoc(doc(db(), 'admins/old'), { status: 'removed', removedBy: 'newUid', permissions: {} }));
    await assertSucceeds(retire('old'));
    // A retired copy cannot be used to come back.
    await assertFails(setDoc(doc(as('third', who(email)), 'admins/third'), {
      fullName: 'Old', email, requestedRole: 'Proponent', role: 'admin', status: 'active',
      permissions: restricted, linkedFromDocumentId: 'old',
    }));
  });
});

describe('admins: pending and self edits', () => {
  const email = 'p@x.com';
  const pending = (over = {}) => setDoc(doc(as('p', who(email, false)), 'admins/p'), {
    fullName: 'P', email, requestedRole: 'Proponent', role: null, status: 'pending', permissions: {},
    createdAt: serverTimestamp(), ...over,
  });
  it('pending profile carries nothing extra', async () => {
    await assertFails(pending({ linkedFromDocumentId: 'super' }));
    await assertFails(pending({ permissions: { responsesDashboard: true } }));
    await assertSucceeds(pending());
  });
  it('a member edits only their own display fields', async () => {
    const ref = doc(as('prop', who('prop@x.com')), 'admins/prop');
    await assertSucceeds(updateDoc(ref, { summaryWidgets: ['a'] }));
    await assertSucceeds(updateDoc(ref, { fullName: 'New name' }));
    for (const patch of [
      { email: 'super@x.com' }, { linkedFromDocumentId: 'super' }, { role: 'superadmin' },
      { permissions: { responsesDelete: true } }, { status: 'removed' }, { requestedRole: 'x' },
    ]) await assertFails(updateDoc(ref, patch));
  });
});

describe('strangers', () => {
  const docs = {
    'needsAssessmentResponses/d': {}, 'interviewInterest/d': {}, 'responses/d': {}, 'interview_contacts/d': {},
    'inquiries/d': { status: 'new' }, 'findingNotes/d': { status: 'draft', authorUid: 'prop' },
    'adviserFeedback/d': { parentId: null, replyCount: 0, status: 'open', authorUid: 'adv' },
    'surveyConfigHistory/d': {}, 'surveyInstruments/d': { status: 'draft', version: 'd' },
    'invites/d': { email: 'victim@x.com', used: false, role: 'admin' },
    'admins/victim': { email: 'victim@x.com', role: 'admin', status: 'active' },
    'appConfig/survey': { status: 'open' }, 'appConfig/signup': { accessCode: 'X' },
  };
  const contexts = {
    anonymous: () => anon(),
    'signed-in stranger': () => as('eve', who('eve@x.com')),
    'pending member': () => as('pend', who('pend@x.com')),
    'removed member': () => as('gone', who('gone@x.com')),
  };
  for (const [label, context] of Object.entries(contexts)) {
    it(`${label} cannot read or change anyone else's data`, async () => {
      for (const [path, data] of Object.entries(docs)) await seed(path, data);
      await seed('admins/pend', { email: 'pend@x.com', role: null, status: 'pending' });
      await seed('admins/gone', { email: 'gone@x.com', role: 'superadmin', status: 'removed' });
      const db = context();
      for (const path of Object.keys(docs)) {
        const ref = doc(db, path);
        await assertFails(updateDoc(ref, { hacked: true }));
        await assertFails(deleteDoc(ref));
        if (!path.startsWith('appConfig')) await assertFails(getDoc(ref));
        if (!path.startsWith('appConfig')) await assertFails(getDocs(collection(db, path.split('/')[0])));
      }
      for (const col of ['findingNotes', 'adviserFeedback', 'surveyConfigHistory', 'surveyInstruments', 'invites', 'appConfig']) {
        await assertFails(addDoc(collection(db, col), { status: 'draft', version: 'n' }));
      }
      // The demo-seed door is closed to them.
      await assertFails(setDoc(doc(db, 'needsAssessmentResponses/x'), { demoSeed: true }));
      await assertFails(addDoc(collection(db, 'interviewInterest'), { demoSeed: true }));
    });
  }
});

describe('demo seed writes', () => {
  it('proponent and superadmin may create any shape; adviser may not', async () => {
    for (const uid of ['prop', 'super']) {
      await assertSucceeds(setDoc(doc(as(uid), `needsAssessmentResponses/${uid}`), { demoSeed: true }));
      await assertSucceeds(setDoc(doc(as(uid), `interviewInterest/${uid}`), { demoSeed: true }));
    }
    await assertFails(setDoc(doc(as('adv'), 'needsAssessmentResponses/a'), { demoSeed: true }));
    await assertFails(setDoc(doc(as('adv'), 'interviewInterest/a'), { demoSeed: true }));
  });
});

// ---------------------------------------------------------------- every admin write in lib/firebase

const pUser = () => as('prop', who('prop@x.com'));
const sUser = () => as('super', who('super@x.com'));
const aUser = () => as('adv', who('adv@x.com'));
const now = serverTimestamp;

describe('client writes: members, invites, access code, survey control', () => {
  it('superadmin member management', async () => {
    const db = sUser();
    await seed('admins/pend', { email: 'pend@x.com', role: null, status: 'pending' });
    await assertSucceeds(getDocs(query(collection(db, 'admins'), where('status', '==', 'pending'))));
    await assertSucceeds(updateDoc(doc(db, 'admins/pend'), { role: 'admin', status: 'active', permissions: {}, approvedAt: now(), approvedBy: 'super', updatedAt: now() }));
    await assertSucceeds(updateDoc(doc(db, 'admins/pend'), { role: 'adviser', permissions: { findingNotes: false }, updatedAt: now() }));
    await assertSucceeds(updateDoc(doc(db, 'admins/pend'), { status: 'removed', removedAt: now(), removedBy: 'super' }));
    await assertSucceeds(deleteDoc(doc(db, 'admins/pend')));
    const invite = await assertSucceeds(addDoc(collection(db, 'invites'), { email: 'n@x.com', role: 'admin', permissions: {}, createdAt: now(), createdBy: 'super', used: false }));
    await assertSucceeds(getDocs(collection(db, 'invites')));
    await assertSucceeds(deleteDoc(invite));
    await assertSucceeds(setDoc(doc(db, 'appConfig/signup'), { accessCode: 'ABCD2345', updatedAt: now(), updatedBy: 'super' }, { merge: true }));
  });
  it('superadmin survey control and history', async () => {
    const db = sUser();
    const cfg = { status: 'closed', instrumentVersion: 'v1', residentMessage: 'm', opensAt: null, closesAt: null, updatedBy: 'super', updatedAt: now() };
    await assertSucceeds(setDoc(doc(db, 'appConfig/survey'), cfg, { merge: true }));
    await assertSucceeds(addDoc(collection(db, 'surveyConfigHistory'), { byUid: 'super', byName: 'S', summary: 's', at: now() }));
    await assertSucceeds(getDocs(query(collection(db, 'surveyConfigHistory'), orderBy('at', 'desc'), limit(8))));
    await assertSucceeds(deleteDoc(doc(db, 'appConfig/survey')));
  });
});

describe('client writes: instruments', () => {
  const inst = (version, status) => ({ version, status, title: 't', steps: [], questions: [], translations: [], baseVersion: null, updatedBy: 'prop', updatedByName: 'P', updatedAt: now() });
  const publish = (db, version, previous, configExists) => {
    const batch = writeBatch(db);
    batch.set(doc(db, 'surveyInstruments', version), { ...inst(version, 'published'), publishedAt: now(), publishedBy: 'prop' });
    if (previous) batch.update(doc(db, 'surveyInstruments', previous), { status: 'archived', updatedBy: 'prop', updatedByName: 'P', updatedAt: now() });
    batch.set(doc(db, 'appConfig/survey'), {
      ...(configExists ? {} : { status: 'open', residentMessage: '', opensAt: null, closesAt: null }),
      instrumentVersion: version, updatedBy: 'prop', updatedAt: now(),
    }, { merge: true });
    return batch.commit();
  };
  it('proponent creates, saves, publishes and deletes drafts', async () => {
    const db = pUser();
    await assertSucceeds(getDoc(doc(db, 'surveyInstruments/v5')));
    await assertSucceeds(setDoc(doc(db, 'surveyInstruments/v5'), inst('v5', 'draft')));
    await assertSucceeds(setDoc(doc(db, 'surveyInstruments/v5'), inst('v5', 'draft')));
    await assertSucceeds(publish(db, 'v5', null, false));
    await assertSucceeds(setDoc(doc(db, 'surveyInstruments/v6'), inst('v6', 'draft')));
    await assertSucceeds(publish(db, 'v6', 'v5', true));
    await assertFails(setDoc(doc(db, 'surveyInstruments/v6'), inst('v6', 'published')));
    await assertFails(deleteDoc(doc(db, 'surveyInstruments/v6')));
    await assertSucceeds(setDoc(doc(db, 'surveyInstruments/v7'), inst('v7', 'draft')));
    await assertSucceeds(deleteDoc(doc(db, 'surveyInstruments/v7')));
    await assertSucceeds(getDoc(doc(anon(), 'surveyInstruments/v6')));
    await assertFails(getDoc(doc(anon(), 'surveyInstruments/v5')));
  });
  it('publishes a bundled draft that was never saved', () => assertSucceeds(publish(pUser(), 'v4', null, false)));
  it('adviser cannot publish', () => assertFails(publish(aUser(), 'v4', null, false)));
});

describe('client writes: findings and review threads', () => {
  const note = { title: 'Title', body: 'x'.repeat(20), tag: 'theme', status: 'draft', questionId: 'A1', authorUid: 'prop', authorName: 'P', createdAt: now(), updatedAt: now() };
  const author = (uid, role) => ({ authorUid: uid, authorName: uid, authorRole: role });
  it('finding note create, edit, finalise, unlock, delete', async () => {
    const db = pUser();
    const ref = await assertSucceeds(addDoc(collection(db, 'findingNotes'), note));
    const edit = { title: 'Title 2', body: 'y'.repeat(20), tag: 'barrier', status: 'final', questionId: 'A1', updatedAt: now() };
    await assertSucceeds(updateDoc(ref, edit));
    await assertSucceeds(updateDoc(ref, { status: 'draft', updatedAt: now() }));
    await assertSucceeds(getDocs(query(collection(db, 'adviserFeedback'), where('targetType', '==', 'note'), where('targetId', '==', ref.id), limit(1))));
    await assertSucceeds(deleteDoc(ref));
  });
  it('root, reply, edit, status cycle, delete', async () => {
    await seed('findingNotes/n1', { authorUid: 'prop', status: 'draft' });
    const a = aUser();
    const p = pUser();
    const root = await assertSucceeds(addDoc(collection(a, 'adviserFeedback'), {
      targetType: 'note', targetId: 'n1', comment: 'Please fix', severity: 'required_fix', status: 'open', parentId: null,
      ...author('adv', 'adviser'), createdAt: now(), updatedAt: now(), resolvedAt: null, replyCount: 0, edited: false,
    }));
    const rootRef = doc(p, 'adviserFeedback', root.id);
    const reply = doc(collection(p, 'adviserFeedback'));
    await assertSucceeds(runTransaction(p, async (tx) => {
      await tx.get(rootRef);
      tx.set(reply, { targetType: 'note', targetId: 'n1', comment: 'Done now', parentId: root.id, ...author('prop', 'admin'), createdAt: now(), updatedAt: now(), edited: false });
      tx.update(rootRef, { replyCount: 1 });
    }));
    await assertSucceeds(updateDoc(reply, { comment: 'Done, see it', edited: true, updatedAt: now() }));
    await assertSucceeds(updateDoc(rootRef, { status: 'addressed', updatedAt: now(), resolvedAt: null }));
    await assertSucceeds(updateDoc(root, { status: 'resolved', updatedAt: now(), resolvedAt: now() }));
    await assertSucceeds(updateDoc(root, { status: 'open', updatedAt: now(), resolvedAt: null }));
    await assertSucceeds(runTransaction(p, async (tx) => {
      await tx.get(reply);
      await tx.get(rootRef);
      tx.delete(reply);
      tx.update(rootRef, { replyCount: 0 });
    }));
    await assertSucceeds(deleteDoc(root));
  });
});

describe('client writes: inbox and bulk delete', () => {
  it('inquiry form, status and delete', async () => {
    const ref = await assertSucceeds(addDoc(collection(anon(), 'inquiries'), { email: 'r@x.com', message: 'hi', status: 'new', createdAt: now() }));
    await assertSucceeds(updateDoc(doc(pUser(), 'inquiries', ref.id), { status: 'read' }));
    await assertSucceeds(deleteDoc(doc(pUser(), 'inquiries', ref.id)));
  });
  it('a full 500 document delete batch', async () => {
    const db = pUser();
    const batch = writeBatch(db);
    for (let i = 0; i < 500; i += 1) batch.delete(doc(db, 'needsAssessmentResponses', `d${i}`));
    await assertSucceeds(batch.commit());
  });
});

// ---------------------------------------------------------------- v1 (default) instrument answers

describe('needsAssessmentResponses: default instrument (English or Filipino, same ids)', () => {
  it('accepts a walk of v1 for each respondent role', async () => {
    const { DEFAULT_INSTRUMENT: v1 } = await import('../../survey/defaultInstrument.ts');
    for (const role of [1, 2, 3, 4, 5, 6]) {
      let answers = {};
      for (let pass = 0; pass < 3; pass += 1) {
        for (const q of v1.questions) {
          if (!model.questionVisible(q, answers)) continue;
          const options = model.visibleOptions(q, answers);
          let value;
          if (q.code === 'A1') value = role;
          else if (q.type === 'single') value = q.code === 'A4' ? 'yes' : q.numericValues ? Number(options[0].id) : String(options[0].id);
          else if (q.type === 'likert') value = 4;
          else if (q.type === 'number') value = q.min ?? 1;
          else if (q.type === 'text') value = 'ñ'.repeat(q.maxLength ?? 500);
          else {
            const all = q.type === 'nested_multi' ? (q.categories ?? []) : options;
            value = all.map((o) => o.id).filter((id) => id !== q.exclusiveId).slice(0, q.maxSelect ?? all.length);
            if (q.type === 'nested_multi') {
              answers[`${q.code}Details`] = Object.fromEntries((q.categories ?? []).map((c) => [c.id, c.items]));
              answers[`${q.code}_other`] = 'iba pa';
            }
          }
          answers = model.normalizeAnswers(v1, { ...answers, [q.code]: value });
        }
      }
      const id = `role${role}`;
      await assertSucceeds(setDoc(doc(anon(), 'needsAssessmentResponses', id), response({
        responseId: id, answers: JSON.parse(JSON.stringify(answers)), instrumentVersion: 'v1', lastStepReached: v1.steps.length,
      })));
    }
  });
});

// ---------------------------------------------------------------- page permissions and research data

describe('page permissions are enforced by the rules', () => {
  const member = (uid, role, permissions) =>
    seed(`admins/${uid}`, { email: `${uid}@x.com`, role, status: 'active', ...(permissions ? { permissions } : {}) });

  beforeEach(async () => {
    await seed('needsAssessmentResponses/r1', { responseId: 'r1', answers: {} });
    await seed('interviewInterest/i1', { email: 'a@x.com', contactStatus: 'not_contacted' });
  });

  it('follows the role defaults when there is no permissions map', async () => {
    await member('bare', 'adviser');
    await assertSucceeds(getDoc(doc(as('prop'), 'needsAssessmentResponses/r1')));
    await assertFails(getDoc(doc(as('prop'), 'interviewInterest/i1')));
    await assertFails(getDoc(doc(as('adv'), 'needsAssessmentResponses/r1')));
    await assertFails(getDoc(doc(as('bare'), 'needsAssessmentResponses/r1')));
    await assertFails(getDocs(collection(as('adv'), 'interviewInterest')));
  });

  it('follows the switches a superadmin set', async () => {
    await member('on', 'adviser', { responsesDashboard: true, interviewInvites: true });
    await member('off', 'admin', { responsesDashboard: false, interviewInvites: false, findingNotes: true });
    await assertSucceeds(getDocs(collection(as('on'), 'needsAssessmentResponses')));
    await assertSucceeds(updateDoc(doc(as('on'), 'interviewInterest/i1'), { contactStatus: 'confirmed' }));
    await assertFails(getDocs(collection(as('off'), 'needsAssessmentResponses')));
    await assertFails(getDoc(doc(as('off'), 'interviewInterest/i1')));
    await assertFails(updateDoc(doc(as('off'), 'interviewInterest/i1'), { contactStatus: 'confirmed' }));
    await assertFails(deleteDoc(doc(as('off'), 'needsAssessmentResponses/r1')));
  });

  it('lets nobody rewrite submitted answers', async () => {
    for (const uid of ['super', 'prop', 'adv']) {
      await assertFails(updateDoc(doc(as(uid), 'needsAssessmentResponses/r1'), { answers: { A1: 1 } }));
    }
  });
});
