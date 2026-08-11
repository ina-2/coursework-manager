import { describe, expect, it } from "vitest";
import { buildCalendarMonth, daysInMonth, formatTokyoHeadingDate, isSameCalendarDate, moveCalendarMonth, normalizeIsoInstant, tokyoDateParts, tokyoDateTimeToIso } from "./date-time-service";

describe("DATE-001 / AC-DATE-001 Japan time", () => {
  it("formats an injected current time for the screen heading", () => {
    expect(formatTokyoHeadingDate("2026-08-11T03:00:00.000Z")).toBe("2026年8月11日");
  });

  it("uses the next date in Japan even while UTC is the previous date", () => {
    expect(tokyoDateParts("2026-08-10T16:30:00.000Z")).toEqual({ year: 2026, month: 8, day: 11 });
  });

  it("moves across month and year boundaries", () => {
    expect(moveCalendarMonth({ year: 2026, month: 8 }, 1)).toEqual({ year: 2026, month: 9 });
    expect(moveCalendarMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(moveCalendarMonth({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
  });

  it("supports common-year and leap-year February", () => {
    expect(daysInMonth(2027, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(buildCalendarMonth(2028, 2).filter((cell) => cell.inCurrentMonth)).toHaveLength(29);
  });

  it("marks today only when year, month, and day all match", () => {
    expect(isSameCalendarDate({ year: 2026, month: 8, day: 11 }, { year: 2026, month: 8, day: 11 })).toBe(true);
    expect(isSameCalendarDate({ year: 2026, month: 9, day: 11 }, { year: 2026, month: 8, day: 11 })).toBe(false);
  });

  it("creates valid Tokyo ISO values at month-end and year-end", () => {
    expect(tokyoDateTimeToIso({ year: 2026, month: 12, day: 31 }, "23:59")).toBe("2026-12-31T14:59:00.000Z");
    expect(tokyoDateTimeToIso({ year: 2027, month: 1, day: 1 }, "00:00")).toBe("2026-12-31T15:00:00.000Z");
  });

  it("requires an ISO 8601 instant with an explicit offset at the API boundary", () => {
    expect(normalizeIsoInstant("2026-08-11T09:00:00+09:00")).toBe("2026-08-11T00:00:00.000Z");
    expect(() => normalizeIsoInstant("2026-08-11T09:00")).toThrow("INVALID_ISO_INSTANT");
  });

  it("AC-CALENDAR-001 rejects dates that Date would normalize into the next month", () => {
    expect(() => normalizeIsoInstant("2027-02-29T09:00:00+09:00")).toThrow("INVALID_ISO_INSTANT");
    expect(() => normalizeIsoInstant("2026-02-31T09:00:00+09:00")).toThrow("INVALID_ISO_INSTANT");
    expect(normalizeIsoInstant("2028-02-29T09:00:00+09:00")).toBe("2028-02-29T00:00:00.000Z");
  });

  it("AC-CALENDAR-001 rejects out-of-range time and offset fields", () => {
    for (const invalid of [
      "2026-02-28T24:00:00+09:00",
      "2026-02-28T23:60:00+09:00",
      "2026-02-28T23:59:60+09:00",
      "2026-02-28T09:00:00+24:00",
      "2026-02-28T09:00:00+09:60",
    ]) expect(() => normalizeIsoInstant(invalid), invalid).toThrow("INVALID_ISO_INSTANT");
  });
});
