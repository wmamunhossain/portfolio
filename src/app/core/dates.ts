const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseYearMonth(value: string): [number, number] {
  const [year, month] = value.split('-').map(Number);
  return [year, month];
}

/** '2022-08' -> 'Aug 2022' */
export function formatMonth(value: string): string {
  const [year, month] = parseYearMonth(value);
  return `${MONTHS[month - 1]} ${year}`;
}

/** Months from start to end (or to now), counted inclusively the way LinkedIn does. */
export function monthsBetween(start: string, end?: string, now: Date = new Date()): number {
  const [sy, sm] = parseYearMonth(start);
  const [ey, em] = end ? parseYearMonth(end) : [now.getFullYear(), now.getMonth() + 1];
  return Math.max(1, (ey - sy) * 12 + (em - sm) + 1);
}

/** 52 -> '4 yr 4 mo' */
export function formatDuration(months: number): string {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts: string[] = [];
  if (years) parts.push(`${years} yr`);
  if (rest) parts.push(`${rest} mo`);
  return parts.join(' ');
}

/** 'Aug 2022 – Present' */
export function formatRange(start: string, end?: string): string {
  return `${formatMonth(start)} – ${end ? formatMonth(end) : 'Present'}`;
}
