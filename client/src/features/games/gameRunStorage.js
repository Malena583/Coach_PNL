const RUN_STORAGE_PREFIX = 'coachpnl:game-run:';
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isGameRunId(value) {
  return typeof value === 'string' && uuidPattern.test(value);
}

function storageKey(gameId) {
  return `${RUN_STORAGE_PREFIX}${gameId}`;
}

export function readGameRun(gameId, totalSteps) {
  try {
    const stored = globalThis.sessionStorage.getItem(storageKey(gameId));
    if (!stored) return null;

    const run = JSON.parse(stored);
    if (
      !isGameRunId(run?.runId) ||
      !Number.isInteger(run.stepIndex) ||
      run.stepIndex < 0 ||
      run.stepIndex > totalSteps
    ) {
      globalThis.sessionStorage.removeItem(storageKey(gameId));
      return null;
    }

    return { runId: run.runId, stepIndex: run.stepIndex };
  } catch {
    return null;
  }
}

export function writeGameRun(gameId, run) {
  try {
    globalThis.sessionStorage.setItem(
      storageKey(gameId),
      JSON.stringify({ runId: run.runId, stepIndex: run.stepIndex }),
    );
  } catch {
    return;
  }
}

export function clearGameRun(gameId) {
  try {
    globalThis.sessionStorage.removeItem(storageKey(gameId));
  } catch {
    return;
  }
}
