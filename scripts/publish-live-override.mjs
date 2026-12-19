/**
 * Publishes survey/instrumentV4.json as the live instrument without the survey builder.
 * Published versions are frozen by firestore.rules, so it writes the next free version
 * (v5, ...), points appConfig/survey at it and archives the old one, like publishDraft().
 *
 *   node scripts/publish-live-override.mjs --dry    read and compare only, no sign-in
 *   node scripts/publish-live-override.mjs          asks for your admin email and password
 */
import fs from 'node:fs';
import readline from 'node:readline';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, getFirestore, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';

const DRY = process.argv.includes('--dry');
const env = Object.fromEntries(
  fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)
    .filter((l) => l.includes('=') && !l.startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')]),
);
const app = initializeApp({
  apiKey: env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: env.NEXT_PUBLIC_FIREBASE_APP_ID,
});
const db = getFirestore(app);
const code = JSON.parse(fs.readFileSync('survey/instrumentV4.json', 'utf8'));

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

const config = (await getDoc(doc(db, 'appConfig', 'survey'))).data();
const liveId = config?.instrumentVersion;
if (!liveId) fail('No live version is configured.');
const live = (await getDoc(doc(db, 'surveyInstruments', liveId))).data();
if (!live) fail(`Live document ${liveId} not found.`);

// Stop if the live version holds anything this override would silently throw away.
const stable = (value) =>
  JSON.stringify(value, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v);
const next = new Map(code.questions.map((q) => [q.code, q]));
const removed = [];
const unexpected = [];
for (const q of live.questions) {
  const c = next.get(q.code);
  if (!c) {
    removed.push(q.code);
    continue;
  }
  for (const field of new Set([...Object.keys(q), ...Object.keys(c)])) {
    if (stable(q[field]) === stable(c[field])) continue;
    const planned = (field === 'hints' && q.code === 'A6') || (['showWhen', 'skipCode'].includes(field) && q.code.startsWith('AC'));
    if (!planned) unexpected.push(`${q.code}.${field}`);
  }
}
const added = code.questions.filter((q) => !live.questions.some((o) => o.code === q.code)).map((q) => q.code);
if (stable(live.steps) !== stable(code.steps)) unexpected.push('steps');

console.log(`Live: ${liveId}, ${live.questions.length} questions. New: ${code.questions.length} questions.`);
console.log(`Removed: ${removed.join(', ') || 'none'}. Added: ${added.join(', ') || 'none'}.`);
if (removed.some((c) => !['A7', 'A8'].includes(c)) || added.length || unexpected.length) {
  fail(`Stopped: the live version has other differences (${unexpected.join(', ') || 'questions'}). Nothing was written.`);
}

let n = Number(liveId.replace(/\D/g, '')) || 4;
let version;
do {
  version = `v${++n}`;
  // Unpublished versions are unreadable before sign-in, so the real check runs after it.
} while (DRY ? false : await getDoc(doc(db, 'surveyInstruments', version)).then((s) => s.exists()).catch(() => false));

if (DRY) {
  console.log(`Dry run: would publish ${version} and archive ${liveId}. Nothing was written.`);
  process.exit(0);
}

const ask = (question, hidden) =>
  new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) rl._writeToOutput = (s) => s.startsWith(question) && process.stdout.write(question);
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write('\n');
      resolve(answer);
    });
  });

const email = (await ask('Admin email: ')).trim();
const password = await ask('Password (hidden): ', true);
const { user } = await signInWithEmailAndPassword(getAuth(app), email, password);

const by = { updatedBy: user.uid, updatedByName: email, updatedAt: serverTimestamp() };
const body = {
  version,
  title: code.title ?? '',
  steps: code.steps,
  questions: code.questions,
  translations: live.translations ?? [],
  baseVersion: liveId,
};
const target = doc(db, 'surveyInstruments', version);
if ((await getDoc(target)).exists()) fail(`${version} already exists. Nothing was written.`);
await setDoc(target, { ...body, status: 'draft', ...by });

const batch = writeBatch(db);
batch.set(target, { ...body, status: 'published', ...by, publishedAt: serverTimestamp(), publishedBy: user.uid });
batch.update(doc(db, 'surveyInstruments', liveId), { status: 'archived', ...by });
batch.update(doc(db, 'appConfig', 'survey'), { instrumentVersion: version, updatedBy: user.uid, updatedAt: serverTimestamp() });
await batch.commit();
console.log(`Done. ${version} is live and ${liveId} is archived.`);
process.exit(0);
