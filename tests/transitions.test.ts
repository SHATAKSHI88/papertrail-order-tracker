import { describe, expect, it } from "vitest";
import { applyAction, type OrderState, type StageAction } from "@/lib/transitions";

const today = "2027-01-11";
const at = (stage: OrderState["stage"], heldFrom: OrderState["heldFrom"] = null) => ({ stage, heldFrom });
const run = (order: OrderState, action: StageAction) => applyAction(order, action, today);

describe("moving to the next stage", () => {
  it.each([
    ["RECEIVED", "DOCS_CHECKED"],
    ["DOCS_CHECKED", "SUBMITTED"],
    ["SUBMITTED", "ISSUED"],
    ["ISSUED", "DELIVERED"],
  ] as const)("allows %s -> %s", (from, to) => {
    const result = run(at(from), { type: "ADVANCE", expectedStage: from, to });
    expect(result).toMatchObject({ ok: true, changes: { stage: to, stageSince: today } });
  });

  it.each([
    ["a skipped stage", "RECEIVED", "SUBMITTED"],
    ["going backwards", "SUBMITTED", "DOCS_CHECKED"],
    ["staying put", "SUBMITTED", "SUBMITTED"],
    ["moving past delivered", "DELIVERED", "RECEIVED"],
  ] as const)("rejects %s", (_name, from, to) => {
    expect(run(at(from), { type: "ADVANCE", expectedStage: from, to }).ok).toBe(false);
  });

  it("rejects moving an order that is on hold", () => {
    const action: StageAction = { type: "ADVANCE", expectedStage: "ON_HOLD", to: "SUBMITTED" };
    expect(run(at("ON_HOLD", "DOCS_CHECKED"), action).ok).toBe(false);
  });

  it("rejects a click from an out-of-date page", () => {
    const action: StageAction = { type: "HOLD", expectedStage: "RECEIVED", reason: "Query" };
    expect(run(at("DOCS_CHECKED"), action).ok).toBe(false);
  });
});

describe("holds", () => {
  const hold = (expectedStage: OrderState["stage"], reason: string): StageAction => ({
    type: "HOLD",
    expectedStage,
    reason,
  });

  it.each(["", "   "])("rejects the reason %j", (reason) => {
    expect(run(at("RECEIVED"), hold("RECEIVED", reason))).toEqual({
      ok: false,
      error: "A hold needs a reason.",
    });
  });

  it("remembers the stage it left and trims the text", () => {
    const result = run(at("SUBMITTED"), {
      type: "HOLD",
      expectedStage: "SUBMITTED",
      reason: " Scan unreadable ",
      holdMessage: "   ",
    });
    expect(result).toMatchObject({
      ok: true,
      changes: { stage: "ON_HOLD", heldFrom: "SUBMITTED", holdReason: "Scan unreadable", holdMessage: null },
    });
  });

  it.each(["DELIVERED", "ON_HOLD"] as const)("cannot start from %s", (stage) => {
    expect(run(at(stage), hold(stage, "Query")).ok).toBe(false);
  });

  it.each(["RECEIVED", "DOCS_CHECKED", "SUBMITTED", "ISSUED"] as const)(
    "resumes to %s and clears the hold",
    (stage) => {
      const result = run(at("ON_HOLD", stage), { type: "RESUME", expectedStage: "ON_HOLD" });
      expect(result).toEqual({
        ok: true,
        changes: { stage, stageSince: today, heldFrom: null, holdReason: null, holdMessage: null },
      });
    },
  );

  it("cannot resume an order that is not on hold", () => {
    expect(run(at("ISSUED"), { type: "RESUME", expectedStage: "ISSUED" }).ok).toBe(false);
  });
});
