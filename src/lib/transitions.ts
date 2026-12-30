import type { Stage } from "../generated/prisma/enums";

// The normal path, in order. ON_HOLD is a detour, not a step.
export const STAGES: Stage[] = ["RECEIVED", "DOCS_CHECKED", "SUBMITTED", "ISSUED", "DELIVERED"];

export function nextStage(stage: Stage): Stage | null {
  const index = STAGES.indexOf(stage);
  if (index === -1) return null; // ON_HOLD
  return STAGES[index + 1] ?? null; // DELIVERED has no next stage
}

export type OrderState = { stage: Stage; heldFrom: Stage | null };

// `expectedStage` is the stage the person saw when they clicked.
export type StageAction = { expectedStage: Stage } & (
  | { type: "ADVANCE"; to: Stage }
  | { type: "HOLD"; reason: string; holdMessage?: string }
  | { type: "RESUME" }
);

// The order fields to save after an allowed action.
export type OrderChanges = {
  stage: Stage;
  stageSince: string;
  heldFrom: Stage | null;
  holdReason: string | null;
  holdMessage: string | null;
};

export type Result = { ok: true; changes: OrderChanges } | { ok: false; error: string };

function allow(stage: Stage, today: string, hold: Partial<OrderChanges> = {}): Result {
  const noHold = { heldFrom: null, holdReason: null, holdMessage: null };
  return { ok: true, changes: { ...noHold, ...hold, stage, stageSince: today } };
}

function reject(error: string): Result {
  return { ok: false, error };
}

export function applyAction(order: OrderState, action: StageAction, today: string): Result {
  if (order.stage !== action.expectedStage) {
    return reject("This order has changed. Reload and try again.");
  }

  switch (action.type) {
    case "ADVANCE": {
      if (order.stage === "ON_HOLD") return reject("Take the order off hold first.");
      if (action.to !== nextStage(order.stage)) {
        return reject("An order can only move to its next stage.");
      }
      return allow(action.to, today);
    }

    case "HOLD": {
      if (order.stage === "ON_HOLD") return reject("The order is already on hold.");
      if (order.stage === "DELIVERED") return reject("A delivered order cannot be put on hold.");
      const reason = action.reason?.trim();
      if (!reason) return reject("A hold needs a reason.");
      return allow("ON_HOLD", today, {
        heldFrom: order.stage,
        holdReason: reason,
        holdMessage: action.holdMessage?.trim() || null,
      });
    }

    case "RESUME": {
      if (order.stage !== "ON_HOLD") return reject("The order is not on hold.");
      if (!order.heldFrom) return reject("The stage before the hold is unknown.");
      return allow(order.heldFrom, today);
    }

    default:
      return reject("Unknown action.");
  }
}
