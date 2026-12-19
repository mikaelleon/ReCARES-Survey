/* Invite claiming and email verification helpers. Run: npm run test:unit */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

// Node 20 cannot load .ts itself, so transpile as admin-hostile-input.test.cjs does.
require.extensions['.ts'] = (mod, file) => {
  const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: 'commonjs', target: 'es2020' },
  });
  mod._compile(out.outputText, file);
};
const {
  EmailVerificationRequiredError,
  inviteBlockedMethod,
  needsTokenRefresh,
  runAuthFlow,
  whenAuthFlowIdle,
} = require(path.resolve(__dirname, '../../lib/auth/inviteFlow.ts'));

test('token is refreshed only when the user is verified and the claim is stale', () => {
  assert.equal(needsTokenRefresh(true, false), true);
  assert.equal(needsTokenRefresh(true, undefined), true);
  assert.equal(needsTokenRefresh(true, true), false);
  assert.equal(needsTokenRefresh(false, false), false);
});

test('invite switches block only the matching provider', () => {
  assert.equal(inviteBlockedMethod({ signInPassword: false }, 'password'), 'password');
  assert.equal(inviteBlockedMethod({ signInPassword: false }, 'google.com'), null);
  assert.equal(inviteBlockedMethod({ signInGoogle: false }, 'google.com'), 'google');
  assert.equal(inviteBlockedMethod({}, 'password'), null);
  assert.equal(inviteBlockedMethod(undefined, undefined), null);
});

test('verification error says whether an email went out', () => {
  assert.match(new EmailVerificationRequiredError('a@b.co', true).message, /We sent a verification link to a@b\.co/);
  assert.match(new EmailVerificationRequiredError('a@b.co', false).message, /could not send/);
});

test('idle waits for running and later-started flows, including failed ones', async () => {
  const done = [];
  let rejectFirst;
  let resolveSecond;
  const first = runAuthFlow(() => new Promise((_, reject) => (rejectFirst = reject)));
  first.catch(() => done.push('first'));
  const waiting = whenAuthFlowIdle().then(() => done.push('idle'));
  const second = runAuthFlow(() => new Promise((resolve) => (resolveSecond = resolve))).then(() =>
    done.push('second'),
  );
  rejectFirst(new Error('x'));
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.deepEqual(done, ['first']);
  resolveSecond();
  await Promise.all([second, waiting]);
  assert.deepEqual(done, ['first', 'second', 'idle']);
});
