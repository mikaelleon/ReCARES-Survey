import { test } from 'node:test';
import assert from 'node:assert/strict';
import { optionDisabled, toggleMulti } from '../../survey/exclusive.ts';

const only = ['status_only', 'do_not_use'];

test('an exclusive choice replaces the others and blocks them', () => {
  assert.deepEqual(toggleMulti(['reserved'], 'do_not_use', only), ['do_not_use']);
  assert.deepEqual(toggleMulti(['do_not_use'], 'reserved', only), ['do_not_use']);
  assert.deepEqual(toggleMulti(['do_not_use'], 'do_not_use', only), []);
  assert.equal(optionDisabled(['status_only'], 'do_not_use', only), true);
  assert.equal(optionDisabled(['reserved'], 'status_only', only), true);
  assert.equal(optionDisabled(['reserved'], 'event', only), false);
});

test('a single exclusive id and a maximum still work', () => {
  assert.deepEqual(toggleMulti(['a'], 'none', 'none'), ['none']);
  assert.deepEqual(toggleMulti(['a', 'b'], 'c', 'none', 2), ['a', 'b']);
  assert.equal(optionDisabled(['a', 'b'], 'c', 'none', 2), true);
});
