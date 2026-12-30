import type { Service, Stage } from "../generated/prisma/enums";
import { addWorkingDays } from "./dates";
import { formatDay } from "./labels";
import { AT_RISK_DAYS, dueDate } from "./status";
import { STAGES } from "./transitions";

export const PICK_LIMIT = 10;

export type PriorityOrder = {
  reference: string;
  customerName: string;
  service: Service;
  receivedOn: string;
  neededBy: string | null;
  stage: Stage;
  heldFrom: Stage | null;
  holdReason: string | null;
};

const ACTIONS: Record<Stage, string> = {
  RECEIVED: "Check the documents",
  DOCS_CHECKED: "Submit the application",
  SUBMITTED: "Chase the issuing authority",
  ISSUED: "Arrange delivery",
  DELIVERED: "Nothing to do",
  ON_HOLD: "Follow up on the hold",
};

// Groups, in the order they are ranked.
const CAN_STILL_BE_SAVED = 0;
const PASSED = 1;
const LATER = 2;

function assess(order: PriorityOrder, today: string) {
  const due = dueDate(order.service, order.receivedOn);
  const customerIsFirst = order.neededBy !== null && order.neededBy < due;
  const deadline = customerIsFirst ? order.neededBy! : due;

  let group = LATER;
  if (deadline < today) group = PASSED;
  else if (deadline <= addWorkingDays(today, AT_RISK_DAYS)) group = CAN_STILL_BE_SAVED;

  // A held order counts as being at the stage it left.
  const progress = STAGES.indexOf(order.heldFrom ?? order.stage);

  return { order, deadline, customerIsFirst, group, progress };
}

type Assessed = ReturnType<typeof assess>;

function compare(a: Assessed, b: Assessed) {
  return (
    a.group - b.group ||
    a.deadline.localeCompare(b.deadline) || // soonest, or oldest if passed
    b.progress - a.progress || // closest to delivery
    a.order.reference.localeCompare(b.order.reference)
  );
}

// Why an open order needs nothing today, or null if it should be ranked.
function waitingReason({ order, group }: Assessed) {
  if (group !== LATER) return null;
  if (order.stage === "SUBMITTED") return "Waiting for the issuing authority, deadline not close";
  if (order.stage === "ON_HOLD") return "On hold, deadline not close";
  return null;
}

function pickReason({ order, deadline, customerIsFirst, group }: Assessed, today: string) {
  const what = customerIsFirst ? "Customer needs it" : "Our due date is";
  let text = `${what} ${formatDay(deadline)}`;
  if (deadline === today) text = `${what} today`;
  if (group === PASSED) {
    text = `${customerIsFirst ? "Customer needed it" : "Our due date was"} ${formatDay(deadline)}`;
  }
  if (order.stage === "ON_HOLD") text += `; on hold: ${order.holdReason ?? "no reason recorded"}`;
  return text;
}

export function prioritise(orders: PriorityOrder[], today: string) {
  const open = orders
    .filter((order) => order.stage !== "DELIVERED")
    .map((order) => assess(order, today))
    .sort(compare);

  const ranked = open.filter((item) => waitingReason(item) === null);

  const picks = ranked.slice(0, PICK_LIMIT).map((item) => ({
    reference: item.order.reference,
    customerName: item.order.customerName,
    stage: item.order.stage,
    action: ACTIONS[item.order.stage],
    reason: pickReason(item, today),
  }));

  const excluded = open
    .filter((item) => !picks.some((pick) => pick.reference === item.order.reference))
    .map((item) => ({
      reference: item.order.reference,
      customerName: item.order.customerName,
      reason: waitingReason(item) ?? `Ranked below the top ${PICK_LIMIT}`,
    }));

  return { picks, excluded };
}
