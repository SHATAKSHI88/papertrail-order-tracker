import { describe, expect, it } from "vitest";
import rows from "../data/orders.json";
import { prepareOrders } from "@/lib/import";

const orders = prepareOrders(rows);

describe("sample data import", () => {
  it("trims and lowercases emails", () => {
    const mei = orders.find((o) => o.reference === "PT-1003");
    expect(mei?.email).toBe("mei.tanaka@example.com");
  });

  it("flags only PT-1007 and PT-1008 as possible duplicates", () => {
    const flagged = orders.filter((o) => o.possibleDuplicate).map((o) => o.reference);
    expect(flagged).toEqual(["PT-1007", "PT-1008"]);
  });

  it("leaves a missing hold reason empty", () => {
    expect(orders.find((o) => o.reference === "PT-1009")?.holdReason).toBeNull();
  });
});
