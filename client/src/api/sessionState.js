export function isAuthEndpoint(url = '') {
  return /\/auth\/(login|register|refresh|logout)(?:\?|$)/.test(url);
}

export class SessionState {
  accessToken = null;
  userId = null;
  epoch = 0;
  pendingControllers = new Set();

  setAccessToken(token) {
    this.accessToken = token;
  }

  setIdentity(userId) {
    if (this.userId === userId) return false;
    this.invalidate();
    this.userId = userId;
    return true;
  }

  prepareRequest(config) {
    const isSessionBound = config._sessionBound === true;
    if (!isSessionBound && isAuthEndpoint(config.url)) return config;

    const controller = new AbortController();
    this.pendingControllers.add(controller);
    config.signal = controller.signal;
    config._sessionEpoch = this.epoch;
    config._sessionController = controller;
    return config;
  }

  completeRequest(config) {
    if (config?._sessionController) {
      this.pendingControllers.delete(config._sessionController);
    }
  }

  isCurrent(config) {
    return config?._sessionEpoch === undefined || config._sessionEpoch === this.epoch;
  }

  clear() {
    this.invalidate();
    this.userId = null;
  }

  invalidate() {
    this.epoch += 1;
    this.accessToken = null;
    for (const controller of this.pendingControllers) {
      controller.abort();
    }
    this.pendingControllers.clear();
  }
}

export const sessionState = new SessionState();

const privateDataCleaners = new Set();

export function registerPrivateDataCleaner(cleaner) {
  privateDataCleaners.add(cleaner);
  return () => privateDataCleaners.delete(cleaner);
}

export function clearPrivateData() {
  for (const cleaner of privateDataCleaners) {
    cleaner();
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('coachpnl:private-data-clear'));
  }
}
