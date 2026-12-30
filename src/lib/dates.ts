// Dates are "YYYY-MM-DD" text. We do the maths in UTC so the computer's
// timezone can never move a date. This format also sorts correctly, so
// dates can be compared with < and >.

function toDate(day: string) {
  return new Date(`${day}T00:00:00Z`);
}

export function isWorkingDay(day: string) {
  const weekday = toDate(day).getUTCDay(); // 0 = Sunday, 6 = Saturday
  return weekday !== 0 && weekday !== 6;
}

function nextDay(day: string) {
  const date = toDate(day);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

// The date that is `count` working days after `start`. `start` is not counted.
export function addWorkingDays(start: string, count: number) {
  let day = start;
  let added = 0;
  while (added < count) {
    day = nextDay(day);
    if (isWorkingDay(day)) added++;
  }
  return day;
}
