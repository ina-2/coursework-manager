export const SCHOOL_TIME_ZONE = "Asia/Tokyo";
const TOKYO_OFFSET = "+09:00";
const DAY_MS = 86_400_000;

export type CalendarDate = { year: number; month: number; day: number };
export type CalendarMonth = Pick<CalendarDate, "year" | "month">;
export type CalendarCell = { date: CalendarDate; inCurrentMonth: boolean };

const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: SCHOOL_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const headingFormatter = new Intl.DateTimeFormat("ja-JP", {
  timeZone: SCHOOL_TIME_ZONE,
  year: "numeric",
  month: "long",
  day: "numeric",
});

export function tokyoDateParts(value: Date | string): CalendarDate {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.valueOf())) throw new Error("INVALID_DATE");
  const parts = Object.fromEntries(partsFormatter.formatToParts(date).map((part) => [part.type, part.value]));
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day) };
}

export function formatTokyoHeadingDate(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.valueOf())) throw new Error("INVALID_DATE");
  return headingFormatter.format(date);
}

export function calendarDateKey(date: CalendarDate) {
  return `${date.year}-${pad(date.month)}-${pad(date.day)}`;
}

export function isSameCalendarDate(left: CalendarDate, right: CalendarDate) {
  return left.year === right.year && left.month === right.month && left.day === right.day;
}

export function isSameTokyoDate(value: Date | string, date: CalendarDate) {
  return isSameCalendarDate(tokyoDateParts(value), date);
}

export function daysInMonth(year: number, month: number) {
  assertMonth(year, month);
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function buildCalendarMonth(year: number, month: number): CalendarCell[] {
  assertMonth(year, month);
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const currentDays = daysInMonth(year, month);
  const cellCount = Math.ceil((firstWeekday + currentDays) / 7) * 7;
  return Array.from({ length: cellCount }, (_, index) => {
    const date = dateFromUtcDay(new Date(Date.UTC(year, month - 1, index - firstWeekday + 1)));
    return { date, inCurrentMonth: date.year === year && date.month === month };
  });
}

export function moveCalendarMonth(month: CalendarMonth, amount: number): CalendarMonth {
  const moved = new Date(Date.UTC(month.year, month.month - 1 + amount, 1));
  return { year: moved.getUTCFullYear(), month: moved.getUTCMonth() + 1 };
}

export function addCalendarDays(date: CalendarDate, amount: number): CalendarDate {
  assertCalendarDate(date);
  return dateFromUtcDay(new Date(Date.UTC(date.year, date.month - 1, date.day + amount)));
}

export function tokyoDateTimeToIso(date: CalendarDate, time: string) {
  assertCalendarDate(date);
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error("INVALID_TIME");
  const parsed = new Date(`${calendarDateKey(date)}T${time}:00${TOKYO_OFFSET}`);
  if (Number.isNaN(parsed.valueOf()) || !isSameTokyoDate(parsed, date)) throw new Error("INVALID_DATE");
  return parsed.toISOString();
}

export function tokyoDateTimeLocal(date: CalendarDate, time: string) {
  assertCalendarDate(date);
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error("INVALID_TIME");
  return `${calendarDateKey(date)}T${time}`;
}

export function tokyoCalendarDayDifference(later: Date | string, earlier: Date | string) {
  return Math.round((dateOrdinal(tokyoDateParts(later)) - dateOrdinal(tokyoDateParts(earlier))) / DAY_MS);
}

export function normalizeIsoInstant(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):(\d{2}))$/.exec(value);
  if (!match) throw new Error("INVALID_ISO_INSTANT");
  const [, yearText, monthText, dayText, hourText, minuteText, secondText = "0", , , offsetHourText, offsetMinuteText] = match;
  const calendarDate = { year: Number(yearText), month: Number(monthText), day: Number(dayText) };
  try {
    assertCalendarDate(calendarDate);
  } catch {
    throw new Error("INVALID_ISO_INSTANT");
  }
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  if (hour > 23 || minute > 59 || second > 59) throw new Error("INVALID_ISO_INSTANT");
  if (offsetHourText !== undefined && (Number(offsetHourText) > 23 || Number(offsetMinuteText) > 59)) {
    throw new Error("INVALID_ISO_INSTANT");
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.valueOf())) throw new Error("INVALID_ISO_INSTANT");
  return parsed.toISOString();
}

function dateOrdinal(date: CalendarDate) {
  return Date.UTC(date.year, date.month - 1, date.day);
}

function dateFromUtcDay(date: Date): CalendarDate {
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

function assertMonth(year: number, month: number) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) throw new Error("INVALID_MONTH");
}

function assertCalendarDate(date: CalendarDate) {
  assertMonth(date.year, date.month);
  if (!Number.isInteger(date.day) || date.day < 1 || date.day > daysInMonth(date.year, date.month)) throw new Error("INVALID_DATE");
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}
