import { TODAY } from "./config";
import { db } from "./db";
import { applyAction, type StageAction } from "./transitions";

const STALE = "This order has changed. Reload and try again.";

export type ActionOutcome = { status: 200 } | { status: 404 | 409 | 422; error: string };

export async function performAction(
  reference: string,
  actor: string,
  action: StageAction,
): Promise<ActionOutcome> {
  // Everything inside the transaction is saved together, or not at all.
  // Inside it we must use `tx`, not `db`.
  return db.$transaction(async (tx): Promise<ActionOutcome> => {
    const order = await tx.order.findUnique({ where: { reference } });
    if (!order) return { status: 404, error: "Order not found." };
    if (order.stage !== action.expectedStage) return { status: 409, error: STALE };

    const result = applyAction(order, action, TODAY);
    if (!result.ok) return { status: 422, error: result.error };

    // The update only matches if the order is still as we read it. If another
    // request got there first, no row matches and count is 0.
    const { count } = await tx.order.updateMany({
      where: { reference, stage: order.stage, heldFrom: order.heldFrom },
      data: result.changes,
    });
    if (count === 0) return { status: 409, error: STALE };

    // When a hold ends its text is cleared from the order, so keep it here.
    const hold = action.type === "RESUME" ? order : result.changes;

    await tx.orderEvent.create({
      data: {
        orderReference: reference,
        action: action.type,
        fromStage: order.stage,
        toStage: result.changes.stage,
        reason: hold.holdReason,
        holdMessage: hold.holdMessage,
        actor,
        onDate: TODAY,
      },
    });

    return { status: 200 };
  });
}
