import type { Service, Stage } from "../generated/prisma/enums";
import { STAGE_LABELS } from "./labels";
import { dueDate, urgency, type Urgency } from "./status";

type ListOrder = {
  reference: string;
  service: Service;
  receivedOn: string;
  stage: Stage;
  neededBy: string | null;
};

// Adds the calculated columns. Open orders come first, earliest due date at the top.
export function toRows<T extends ListOrder>(orders: T[], today: string) {
  return orders
    .map((order) => {
      const due = dueDate(order.service, order.receivedOn);
      return {
        ...order,
        due,
        urgency: urgency(order, today),
        neededBeforeDue:
          order.stage !== "DELIVERED" && order.neededBy !== null && order.neededBy < due,
      };
    })
    .sort(
      (a, b) =>
        Number(a.stage === "DELIVERED") - Number(b.stage === "DELIVERED") ||
        a.due.localeCompare(b.due) ||
        a.reference.localeCompare(b.reference),
    );
}

export type Filters = { stage: Stage | null; status: Urgency };

// The URL can contain anything, so unknown values mean "no filter".
export function parseFilters(params: { stage?: string | string[]; status?: string | string[] }): Filters {
  const { stage, status } = params;
  return {
    stage: typeof stage === "string" && Object.hasOwn(STAGE_LABELS, stage) ? (stage as Stage) : null,
    status: status === "LATE" || status === "AT_RISK" ? status : null,
  };
}

export function filterRows<T extends { stage: Stage; urgency: Urgency }>(rows: T[], filters: Filters) {
  return rows.filter(
    (row) =>
      (filters.stage === null || row.stage === filters.stage) &&
      (filters.status === null || row.urgency === filters.status),
  );
}
