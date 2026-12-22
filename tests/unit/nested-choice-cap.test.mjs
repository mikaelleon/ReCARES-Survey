import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateStep } from '../../survey/model.ts';
import { optionDisabled, toggleMulti } from '../../survey/exclusive.ts';

const inst = {
  version: 'test',
  status: 'draft',
  title: 'Test',
  steps: [{ id: 's1', title: 'One' }],
  questions: [
    {
      code: 'CC25',
      stepId: 's1',
      type: 'nested_multi',
      text: 'Pick up to 3.',
      exclusiveId: 'none_of_these',
      maxSelect: 3,
      categories: ['a', 'b', 'c', 'd'].map((id) => ({ id, label: id, items: ['x', 'Other'] })),
      options: [
        { id: 'none_of_these', label: 'None of these' },
        { id: 'other', label: 'Other' },
      ],
    },
  ],
};

test('categories stop at the cap and details stay optional', () => {
  assert.deepEqual(validateStep(inst, 1, { CC25: ['a', 'b', 'c'] }), {});
  assert.match(validateStep(inst, 1, { CC25: ['a', 'b', 'c', 'd'] }).CC25, /at most 3/);
  assert.deepEqual(validateStep(inst, 1, { CC25: ['none_of_these'] }), {});
  assert.deepEqual(validateStep(inst, 1, { CC25: ['a'], CC25Details: {} }), {});
});

test('the form blocks a fourth category and keeps none-of-these exclusive', () => {
  const three = ['a', 'b', 'c'];
  assert.equal(optionDisabled(three, 'd', 'none_of_these', 3), true);
  assert.equal(optionDisabled(three, 'a', 'none_of_these', 3), false);
  assert.deepEqual(toggleMulti(three, 'd', 'none_of_these', 3), three);
  assert.deepEqual(toggleMulti(['a'], 'none_of_these', 'none_of_these', 3), ['none_of_these']);
});
