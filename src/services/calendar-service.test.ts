import { describe, expect, it } from "vitest";
import { calendarDateTimeAt, calendarTime, occursOnCalendarDate, showsPersonalCalendarItems } from "./calendar-service";

describe("DATE-001 / AC-CALENDAR-001 calendar service", () => {
  it("uses year, month, and day when matching calendar items", () => {
    expect(occursOnCalendarDate("2026-09-11T03:00:00.000Z", { year: 2026, month: 9, day: 11 })).toBe(true);
    expect(occursOnCalendarDate("2026-09-11T03:00:00.000Z", { year: 2026, month: 8, day: 11 })).toBe(false);
    expect(occursOnCalendarDate("2025-09-11T03:00:00.000Z", { year: 2026, month: 9, day: 11 })).toBe(false);
  });

  it("formats time in Japan time", () => {
    expect(calendarTime("2026-08-10T16:40:00.000Z")).toBe("01:40");
  });

  it("creates an ISO timestamp from any selected Tokyo date, including leap day", () => {
    expect(calendarDateTimeAt({ year: 2028, month: 2, day: 29 }, "09:15")).toBe("2028-02-29T00:15:00.000Z");
    expect(() => calendarDateTimeAt({ year: 2027, month: 2, day: 29 }, "09:15")).toThrow("INVALID_DATE");
  });

  it("hides personal items in a group-only scope", () => {
    expect(showsPersonalCalendarItems("all")).toBe(true);
    expect(showsPersonalCalendarItems("personal")).toBe(true);
    expect(showsPersonalCalendarItems("group-1")).toBe(false);
  });
});
