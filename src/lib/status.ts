import type { Service, Stage } from "../generated/prisma/enums";
import { addWorkingDays } from "./dates";

export const TARGET_DAYS: Record<Service, number> = {
  POLICE_CERT: 10,
  APOSTILLE: 7,
  FINGERPRINT: 3,
};

export const AT_RISK_DAYS = 2;

export type Urgency = "LATE" | "AT_RISK" | null;

type OrderDates = { service: Service; receivedOn: string; stage: Stage };

export function dueDate(service: Service, receivedOn: string) {
  return addWorkingDays(receivedOn, TARGET_DAYS[service]);
}

// Holds are ignored on purpose: they do not pause the due date.
export function urgency(order: OrderDates, today: string): Urgency {
  if (order.stage === "DELIVERED") return null;

  const due = dueDate(order.service, order.receivedOn);
  if (due < today) return "LATE";
  if (due <= addWorkingDays(today, AT_RISK_DAYS)) return "AT_RISK";
  return null;
}
