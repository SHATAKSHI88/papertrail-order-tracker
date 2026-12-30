import { describe, expect, it } from "vitest";
import rows from "../data/orders.json";
import { TODAY } from "@/lib/config";
import { prepareOrders } from "@/lib/import";
import { filterRows, parseFilters, toRows } from "@/lib/order-list";

const all = toRows(prepareOrders(rows), TODAY);
const references = (params: { stage?: string; status?: string }) =>
  filterRows(all, parseFilters(params)).map((row) => row.reference).sort();

describe("order list", () => {
  it("lists the most overdue open order first and delivered orders last", () => {
    expect(all[0].reference).toBe("PT-1009");
    expect(all.at(-1)?.reference).toBe("PT-1005");
  });

  it("flags orders needed before our due date", () => {
    const flagged = all.filter((row) => row.neededBeforeDue).map((row) => row.reference);
    expect(flagged.sort()).toEqual(["PT-1007", "PT-1008", "PT-1011"]);
  });

  it("filters by stage and status together", () => {
    expect(references({ stage: "ON_HOLD", status: "LATE" })).toEqual(["PT-1009"]);
    expect(references({ stage: "RECEIVED", status: "AT_RISK" })).toEqual(["PT-1003", "PT-1007", "PT-1008"]);
  });

  it("ignores unknown filter values", () => {
    expect(references({ stage: "toString", status: "nonsense" })).toHaveLength(12);
  });
});
