import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isGlobalLoading,
  runWithGlobalLoading,
  startGlobalLoading,
  stopGlobalLoading,
  subscribeGlobalLoading,
} from './globalLoading.js';

test('tracks overlapping operations and clears loading in finally', async () => {
  const states = [];
  const unsubscribe = subscribeGlobalLoading((loading) => states.push(loading));
  startGlobalLoading();
  startGlobalLoading();
  assert.equal(isGlobalLoading(), true);
  stopGlobalLoading();
  assert.equal(isGlobalLoading(), true);
  stopGlobalLoading();
  assert.equal(isGlobalLoading(), false);

  await assert.rejects(runWithGlobalLoading(async () => {
    assert.equal(isGlobalLoading(), true);
    throw new Error('failure');
  }), /failure/);
  assert.equal(isGlobalLoading(), false);
  assert.deepEqual(states, [false, true, true, true, false, true, false]);
  unsubscribe();
});
