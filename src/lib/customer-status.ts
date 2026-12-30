import type { Service, Stage } from "../generated/prisma/enums";
import { formatDay, SERVICE_LABELS } from "./labels";
import { dueDate } from "./status";

// Everything a customer receives. Add a field here only if they need it.
export type CustomerStatus = {
  reference: string;
  service: string;
  status: string;
  message: string;
  timing: string | null;
};

type Order = {
  reference: string;
  service: Service;
  receivedOn: string;
  stage: Stage;
  holdMessage: string | null;
};

const WORDING: Record<Stage, { status: string; message: string }> = {
  RECEIVED: { status: "We have your order", message: "Next, we will check your documents." },
  DOCS_CHECKED: { status: "Your documents are checked", message: "Next, we will submit your application." },
  SUBMITTED: { status: "Your application is submitted", message: "We are waiting for your document to be issued." },
  ISSUED: { status: "Your document is issued", message: "Next, we will deliver it to you." },
  DELIVERED: { status: "Delivered", message: "Your order is complete." },
  ON_HOLD: {
    status: "Your order is paused",
    message: "We are looking into something on your order. Our team may contact you.",
  },
};

function timing(order: Order, today: string) {
  if (order.stage === "DELIVERED") return null;
  const due = dueDate(order.service, order.receivedOn);
  return due < today ? "This is taking longer than expected." : `Expected by ${formatDay(due)}.`;
}

export function toCustomerStatus(order: Order, today: string): CustomerStatus {
  const { status, message } = WORDING[order.stage];
  const holdMessage = order.stage === "ON_HOLD" ? order.holdMessage : null;

  // List each field by name. Never spread `...order` into this object.
  return {
    reference: order.reference,
    service: SERVICE_LABELS[order.service],
    status,
    message: holdMessage ?? message,
    timing: timing(order, today),
  };
}
