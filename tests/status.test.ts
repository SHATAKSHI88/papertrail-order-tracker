import { describe, expect, it } from "vitest";
import rows from "../data/orders.json";
import { TODAY } from "@/lib/config";
import { prepareOrders } from "@/lib/import";
import { dueDate, urgency } from "@/lib/status";

// FINGERPRINT orders (3 working days), named by when they were received.
const order = (receivedOn: string, stage: "RECEIVED" | "DELIVERED" | "ON_HOLD" = "RECEIVED") =>
  ({ service: "FINGERPRINT", receivedOn, stage }) as const;

describe("late and at risk, with today = Monday 11 January", () => {
  const today = "2027-01-11";

  it.each([
    ["due Fri 8, before today", "2027-01-05", "LATE"],
    ["due today", "2027-01-06", "AT_RISK"],
    ["due Wed 13, 2 working days away", "2027-01-08", "AT_RISK"],
    ["due Thu 14, 3 working days away", "2027-01-11", null],
  ])("%s", (_name, receivedOn, expected) => {
    expect(urgency(order(receivedOn), today)).toBe(expected);
  });

  it("is neither once delivered", () => {
    expect(urgency(order("2027-01-05", "DELIVERED"), today)).toBeNull();
  });

  it("does not pause while on hold", () => {
    expect(urgency(order("2027-01-05", "ON_HOLD"), today)).toBe("LATE");
  });
});

describe("at risk window over a weekend, with today = Thursday 14 January", () => {
  it("includes Monday 18 but not Tuesday 19", () => {
    expect(urgency(order("2027-01-13"), "2027-01-14")).toBe("AT_RISK");
    expect(urgency(order("2027-01-14"), "2027-01-14")).toBeNull();
  });
});

describe("sample data on TODAY", () => {
  it.each([
    ["PT-1001", "2027-01-07", "LATE"],
    ["PT-1002", "2027-01-11", "AT_RISK"],
    ["PT-1003", "2027-01-12", "AT_RISK"],
    ["PT-1004", "2027-01-18", null],
    ["PT-1005", "2026-12-30", null],
    ["PT-1006", "2027-01-15", null],
    ["PT-1007", "2027-01-13", "AT_RISK"],
    ["PT-1008", "2027-01-13", "AT_RISK"],
    ["PT-1009", "2027-01-06", "LATE"],
    ["PT-1010", "2027-01-08", "LATE"],
    ["PT-1011", "2027-01-22", null],
    ["PT-1012", "2027-01-08", "LATE"],
  ])("%s is due %s", (reference, due, expected) => {
    const found = prepareOrders(rows).find((o) => o.reference === reference)!;
    expect(dueDate(found.service, found.receivedOn)).toBe(due);
    expect(urgency(found, TODAY)).toBe(expected);
  });
});
