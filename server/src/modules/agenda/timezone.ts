const localDateTimePattern =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

type LocalDateTimeParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

function getZonedParts(date: Date, timeZone: string): LocalDateTimeParts {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, Number(value)]),
  );
  return {
    year: values.year,
    month: values.month,
    day: values.day,
    hour: values.hour,
    minute: values.minute,
  };
}

function sameParts(left: LocalDateTimeParts, right: LocalDateTimeParts): boolean {
  return (
    left.year === right.year &&
    left.month === right.month &&
    left.day === right.day &&
    left.hour === right.hour &&
    left.minute === right.minute
  );
}

export function localDateTimeToUtc(
  value: string,
  timeZone: string,
): Date | null {
  const match = localDateTimePattern.exec(value);
  if (!match) return null;
  const requested: LocalDateTimeParts = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
  };
  const wallTime = Date.UTC(
    requested.year,
    requested.month - 1,
    requested.day,
    requested.hour,
    requested.minute,
  );
  if (
    !sameParts(
      {
        year: new Date(wallTime).getUTCFullYear(),
        month: new Date(wallTime).getUTCMonth() + 1,
        day: new Date(wallTime).getUTCDate(),
        hour: new Date(wallTime).getUTCHours(),
        minute: new Date(wallTime).getUTCMinutes(),
      },
      requested,
    )
  ) {
    return null;
  }

  let candidate = wallTime;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const zoned = getZonedParts(new Date(candidate), timeZone);
    const representedWallTime = Date.UTC(
      zoned.year,
      zoned.month - 1,
      zoned.day,
      zoned.hour,
      zoned.minute,
    );
    const nextCandidate = wallTime - (representedWallTime - candidate);
    if (nextCandidate === candidate) break;
    candidate = nextCandidate;
  }

  const result = new Date(candidate);
  return sameParts(getZonedParts(result, timeZone), requested) ? result : null;
}

export function utcToLocalDateTime(date: Date, timeZone: string): string {
  const parts = getZonedParts(date, timeZone);
  return `${String(parts.year).padStart(4, '0')}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}T${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`;
}
