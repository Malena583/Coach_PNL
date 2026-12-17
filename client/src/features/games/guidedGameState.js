export function transitionGuidedStep(currentStep, totalSteps, direction) {
  if (!Number.isInteger(totalSteps) || totalSteps < 1) return 0;
  const boundedStep = Math.min(Math.max(currentStep, 0), totalSteps);

  if (direction === 'NEXT') {
    return Math.min(boundedStep + 1, totalSteps);
  }
  if (direction === 'PREVIOUS') {
    return Math.max(boundedStep - 1, 0);
  }
  return boundedStep;
}

export function isGuidedGameFinished(currentStep, totalSteps) {
  return Number.isInteger(totalSteps) && totalSteps > 0 && currentStep >= totalSteps;
}
