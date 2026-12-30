import type { Service, Stage } from "../generated/prisma/enums";

// The shape of one entry in data/orders.json.
export type RawOrder = {
  reference: string;
  customerName: string;
  email: string;
  service: string;
  receivedOn: string;
  stage: string;
  stageSince: string;
  neededBy: string | null;
  heldFrom: string | null;
  holdReason: string | null;
};

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

// Same customer, service and dates: probably the same request entered twice.
function duplicateKey(o: RawOrder) {
  return [normalizeEmail(o.email), o.service, o.receivedOn, o.neededBy].join("|");
}

export function prepareOrders(rows: RawOrder[]) {
  return rows.map((row) => ({
    ...row,
    email: normalizeEmail(row.email),
    // JSON only gives us strings, so we tell TypeScript which enums these are.
    // Prisma rejects an unknown value when the row is saved.
    service: row.service as Service,
    stage: row.stage as Stage,
    heldFrom: row.heldFrom as Stage | null,
    possibleDuplicate: rows.some(
      (other) => other.reference !== row.reference && duplicateKey(other) === duplicateKey(row),
    ),
  }));
}
