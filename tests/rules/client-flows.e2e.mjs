// The app's own sign-up, claim and relink code, and both demo seed scripts, against the emulators:
//   firebase emulators:exec --only firestore,auth --project demo-recares "node --test tests/rules/client-flows.e2e.mjs"
// Named .e2e so `npm run test:rules` (Firestore only) does not pick it up.
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { register } from 'node:module';
import { fileURLToPath } from 'node:url';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';

const PROJECT = 'demo-recares';
const AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST;
assert.ok(AUTH && process.env.FIRESTORE_EMULATOR_HOST, 'Run through firebase emulators:exec --only firestore,auth');

Object.assign(process.env, {
  NEXT_PUBLIC_USE_FIREBASE_EMULATORS: '1',
  NEXT_PUBLIC_FIREBASE_API_KEY: 'demo-key',
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: `${PROJECT}.firebaseapp.com`,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: PROJECT,
  NEXT_PUBLIC_FIREBASE_APP_ID: 'demo-app',
  NEXT_PUBLIC_ADMIN_ACCESS_CODE: 'TESTCODE',
});
register('../../scripts/ts-alias-hooks.mjs', import.meta.url);
const client = await import('../../lib/firebase/auth.ts');
const members = await import('../../lib/firebase/adminManage.ts');
const publicWrites = await import('../../lib/firebase/firestore.ts');
const { getFirebaseAuth } = await import('../../lib/firebase/config.ts');

const PASSWORD = `pw-${Math.random().toString(36).slice(2)}`;
let env;

const rest = async (path, body, admin = false) => {
  const res = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(admin ? { authorization: 'Bearer owner' } : {}) },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  assert.equal(res.status, 200, JSON.stringify(json));
  return json;
};
const verify = (localId) => rest(`projects/${PROJECT}/accounts:update`, { localId, emailVerified: true }, true);
const account = async (email, { verified = true } = {}) => {
  const { localId } = await rest('accounts:signUp?key=demo-key', { email, password: PASSWORD });
  if (verified) await verify(localId);
  return localId;
};
const peek = async (fn) => {
  let out;
  await env.withSecurityRulesDisabled(async (ctx) => { out = await fn(ctx.firestore()); });
  return out;
};
const read = (path) => peek(async (db) => (await getDoc(doc(db, path))).data());
const seed = (path, data) => peek((db) => setDoc(doc(db, path), data));
const count = (col) => peek(async (db) => (await getDocs(collection(db, col))).size);
const logout = () => getFirebaseAuth().signOut();

before(async () => {
  env = await initializeTestEnvironment({
    projectId: PROJECT,
    firestore: { rules: fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8') },
  });
  await env.clearFirestore();
  await fetch(`http://${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' });
  const uid = await account('super@x.com');
  await seed(`admins/${uid}`, { fullName: 'S', email: 'super@x.com', role: 'superadmin', status: 'active', permissions: {} });
});
after(async () => { await logout(); await env?.cleanup(); });

describe('app code against the rules', () => {
  it('public form writes', async () => {
    await logout();
    await publicWrites.submitNeedsAssessment({
      responseId: 'r1', submittedDate: '2026-12-19', status: 'complete', lastStepReached: 3, deviceClass: 'phone',
      answers: { A1: 1 }, instrumentVersion: 'v1', consentGiven: true, consentNoticeVersion: '2026-12-19',
    });
    await publicWrites.submitInterviewInvitation({
      email: 'r@x.com', interviewFormat: 'Online', preferredDate: '2026-12-21', preferredClock: '18:30',
      preferredDays: ['Monday'], preferredTime: 'Evening', addressAs: undefined,
    });
    await publicWrites.submitInquiry({ email: 'r@x.com', message: 'hello' });
    assert.equal(await count('interviewInterest'), 1);
  });

  it('invite: register, verify, claim on login', async () => {
    await client.loginWithEmail('super@x.com', PASSWORD);
    const invite = await members.createInvite({
      email: 'Inv@x.com', role: 'adviser', permissions: { findingNotes: true, signInGoogle: false }, createdBy: 'super',
    });
    await logout();
    await assert.rejects(
      client.registerAdminFromInvite({ fullName: 'I', email: 'inv@x.com', password: PASSWORD, inviteId: invite.id }),
      { name: 'EmailVerificationRequiredError' },
    );
    assert.equal((await read(`invites/${invite.id}`)).used, false);
    const { localId } = await rest('accounts:signInWithPassword?key=demo-key', { email: 'inv@x.com', password: PASSWORD, returnSecureToken: true });
    await verify(localId);
    await client.loginWithEmail('inv@x.com', PASSWORD);
    assert.equal((await read(`admins/${localId}`)).role, 'adviser');
    assert.deepEqual((await read(`admins/${localId}`)).permissions, { findingNotes: true, signInGoogle: false });
    assert.equal((await read(`invites/${invite.id}`)).used, true);
    await logout();
  });

  it('access-code signup stays pending, superadmin approves', async () => {
    await client.registerAdmin({ fullName: 'P', email: 'pend@x.com', password: PASSWORD, requestedRole: 'Proponent', accessCode: 'testcode' });
    const uid = getFirebaseAuth().currentUser.uid;
    assert.equal((await read(`admins/${uid}`)).status, 'pending');
    await logout();
    await client.loginWithEmail('super@x.com', PASSWORD);
    await members.approvePendingAdmin({ uid, role: 'admin', permissions: { responsesDashboard: true }, approvedBy: 'super' });
    await logout();
    await client.loginWithEmail('pend@x.com', PASSWORD);
    await client.saveSummaryWidgets(uid, []);
    await logout();
  });

  const relinks = {
    'legacy proponent without permissions': ['admin', undefined],
    'legacy adviser with an empty map': ['adviser', {}],
    'legacy superadmin without permissions': ['superadmin', undefined],
    'restricted proponent': ['admin', { responsesDashboard: true, responsesDelete: false, signInGoogle: false }],
  };
  Object.entries(relinks).forEach(([name, [role, permissions]], i) => {
    it(`relink on login: ${name}`, async () => {
      const email = `old${i}@x.com`;
      const uid = await account(email);
      await seed(`admins/wrong${i}`, { fullName: 'O', email, role, status: 'active', ...(permissions ? { permissions } : {}) });
      await client.loginWithEmail(email, PASSWORD);
      const linked = await read(`admins/${uid}`);
      assert.equal(linked?.linkedFromDocumentId, `wrong${i}`);
      assert.equal(linked.role, role);
      assert.equal((await read(`admins/wrong${i}`)).status, 'removed');
      await logout();
    });
  });
});

describe('demo seed scripts', () => {
  const run = (script, args = [], extra = {}) => {
    const res = spawnSync(process.execPath, [fileURLToPath(new URL(`../../scripts/${script}`, import.meta.url)), ...args], {
      encoding: 'utf8',
      env: { ...process.env, SEED_ADMIN_EMAIL: 'super@x.com', SEED_ADMIN_PASSWORD: PASSWORD, ...extra },
    });
    return { status: res.status, out: `${res.stdout}\n${res.stderr}` };
  };
  const counts = async () => [await count('needsAssessmentResponses'), await count('interviewInterest')];

  for (const script of ['seed-demo-data.mjs', 'seed-demo-data-v2.mjs']) {
    it(`${script}: seed, reseed, clear`, async (t) => {
      const before_ = await counts();
      const first = run(script);
      assert.equal(first.status, 0, first.out.slice(-1500));
      assert.match(first.out, /project "demo-recares"/);
      const seeded = await counts();
      t.diagnostic(first.out.match(/Written .*/)[0]);
      assert.ok(seeded[0] > before_[0] + 50 && seeded[1] > before_[1]);
      const again = run(script);
      assert.equal(again.status, 0, again.out.slice(-1500));
      assert.match(again.out, /Written 0, already present [1-9]/);
      const cleared = run(script, ['--clear']);
      assert.equal(cleared.status, 0, cleared.out.slice(-1500));
      assert.deepEqual(await counts(), before_);
    });
    it(`${script}: clear error without credentials`, () => {
      const res = run(script, ['--clear'], { SEED_ADMIN_PASSWORD: '' });
      assert.equal(res.status, 1);
      assert.match(res.out, /Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD/);
    });
  }
  it('seed-demo-data-v2.mjs --reset', () => {
    const res = run('seed-demo-data-v2.mjs', ['--reset']);
    assert.equal(res.status, 0, res.out.slice(-1500));
  });
  it('refuses a half-configured emulator', () => {
    const res = run('seed-demo-data.mjs', ['--clear'], { FIREBASE_AUTH_EMULATOR_HOST: '' });
    assert.equal(res.status, 1);
    assert.match(res.out, /Set both/);
  });
});
