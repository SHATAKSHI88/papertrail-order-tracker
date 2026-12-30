import { describe, expect, it } from "vitest";
import rows from "../data/orders.json";
import { TODAY } from "@/lib/config";
import { prepareOrders } from "@/lib/import";
import { prioritise, type PriorityOrder } from "@/lib/priority";

const references = (list: { reference: string }[]) => list.map((item) => item.reference);

// FINGERPRINT: due 3 working days after receipt. Today is Monday 11 January.
const order = (reference: string, changes: Partial<PriorityOrder> = {}): PriorityOrder => ({
  reference,
  customerName: "Test",
  service: "FINGERPRINT",
  receivedOn: "2027-01-08", // due Wed 13
  neededBy: null,
  stage: "RECEIVED",
  heldFrom: null,
  holdReason: null,
  ...changes,
});
const run = (...orders: PriorityOrder[]) => prioritise(orders, "2027-01-11");

describe("sample data", () => {
  const result = prioritise(prepareOrders(rows), TODAY);

  it("picks these orders in this order", () => {
    expect(references(result.picks)).toEqual(
      ["1002", "1003", "1007", "1008", "1009", "1001", "1010", "1012", "1011"].map((n) => `PT-${n}`),
    );
  });

  it("lists the open orders it left out", () => {
    expect(references(result.excluded)).toEqual(["PT-1006", "PT-1004"]);
  });
});

describe("ranking rules", () => {
  it("puts saveable deadlines first, then passed, then later", () => {
    const later = order("A", { receivedOn: "2027-01-11" }); // due Thu 14
    const passed = order("B", { receivedOn: "2027-01-05" }); // due Fri 8
    const saveable = order("C");
    expect(references(run(later, passed, saveable).picks)).toEqual(["C", "B", "A"]);
  });

  it("uses the needed-by date when it is earlier", () => {
    const [pick] = run(order("A", { neededBy: "2027-01-07" })).picks;
    expect(pick.reason).toBe("Customer needed it Thu 7 Jan 2027");
  });

  it("breaks ties by stage, using the stage a held order left", () => {
    const received = order("A");
    const held = order("B", { stage: "ON_HOLD", heldFrom: "ISSUED" });
    const checked = order("C", { stage: "DOCS_CHECKED" });
    expect(references(run(received, checked, held).picks)).toEqual(["B", "C", "A"]);
  });

  it.each([
    { stage: "SUBMITTED" },
    { stage: "ON_HOLD", heldFrom: "RECEIVED" },
  ] as const)("includes $stage only when the deadline is close or passed", (state) => {
    const close = order("A", state); // due Wed 13
    const passed = order("B", { ...state, receivedOn: "2027-01-05" });
    const far = order("C", { ...state, receivedOn: "2027-01-11" }); // due Thu 14
    const result = run(close, passed, far);
    expect(references(result.picks)).toEqual(["A", "B"]);
    expect(references(result.excluded)).toEqual(["C"]);
  });

  it("ignores delivered orders", () => {
    expect(run(order("A", { stage: "DELIVERED" }))).toEqual({ picks: [], excluded: [] });
  });

  it("shows at most 10 and says why the rest are left out", () => {
    const many = Array.from({ length: 12 }, (_, i) => order(`A${String(i).padStart(2, "0")}`));
    const result = run(...many);
    expect(result.picks).toHaveLength(10);
    expect(result.excluded.map((item) => item.reason)).toEqual(Array(2).fill("Ranked below the top 10"));
  });
});
