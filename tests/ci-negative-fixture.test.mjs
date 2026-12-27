import assert from 'node:assert/strict';
import test from 'node:test';

test('T002 intentional negative fixture fails CI and must never be merged', () => {
  assert.fail('Intentional T002 pull request gate verification');
});
