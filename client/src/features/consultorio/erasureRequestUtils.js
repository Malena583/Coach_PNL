const millisecondsPerDay = 24 * 60 * 60 * 1000;

export function getDaysOpen(requestedAt, now = new Date()) {
  const requestedDate = new Date(requestedAt);
  const requestDay = Date.UTC(
    requestedDate.getUTCFullYear(),
    requestedDate.getUTCMonth(),
    requestedDate.getUTCDate(),
  );
  const currentDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.max(0, Math.floor((currentDay - requestDay) / millisecondsPerDay));
}
