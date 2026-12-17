import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isGuidedGameFinished,
  transitionGuidedStep,
} from './guidedGameState.js';

test('guided navigation stays within the first step and closing screen', () => {
  assert.equal(transitionGuidedStep(0, 3, 'PREVIOUS'), 0);
  assert.equal(transitionGuidedStep(2, 3, 'NEXT'), 3);
  assert.equal(transitionGuidedStep(3, 3, 'NEXT'), 3);
  assert.equal(transitionGuidedStep(3, 3, 'PREVIOUS'), 2);
  assert.equal(isGuidedGameFinished(3, 3), true);
  assert.equal(isGuidedGameFinished(2, 3), false);
});
