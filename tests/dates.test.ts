import { describe, expect, it } from "vitest";
import { addWorkingDays, isWorkingDay } from "@/lib/dates";

describe("working days", () => {
  it("skips Saturday and Sunday", () => {
    expect(isWorkingDay("2027-01-09")).toBe(false);
    expect(isWorkingDay("2027-01-10")).toBe(false);
    expect(addWorkingDays("2027-01-08", 1)).toBe("2027-01-11"); // Fri -> Mon
  });

  it("counts Monday as day 1 for weekend receipt", () => {
    expect(addWorkingDays("2027-01-09", 1)).toBe("2027-01-11"); // Saturday
    expect(addWorkingDays("2027-01-10", 1)).toBe("2027-01-11"); // Sunday
  });

  it("counts public holidays and crosses the year end", () => {
    expect(addWorkingDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});
