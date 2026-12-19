import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draftNeedsConsent, readDraft, writeDraft } from '../../survey/draft.ts';

const draft = { answers: {}, currentStep: 2, lastStepReached: 1, consentedAt: 1 };

test('a draft needs consent again unless it records the current notice', () => {
  assert.equal(draftNeedsConsent(draft, '2026-12-19'), true);
  assert.equal(draftNeedsConsent({ ...draft, consentNoticeVersion: '2026-01-01' }, '2026-12-19'), true);
  assert.equal(draftNeedsConsent({ ...draft, consentNoticeVersion: '2026-12-19' }, '2026-12-19'), false);
});

test('the agreed notice version survives a save and reload', () => {
  const store = new Map();
  globalThis.window = {
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
  };
  try {
    writeDraft({ ...draft, consentNoticeVersion: '2026-12-19' });
    assert.equal(readDraft().consentNoticeVersion, '2026-12-19');
  } finally {
    delete globalThis.window;
  }
});
