import { TODAY } from "@/lib/config";
import { toCustomerStatus } from "@/lib/customer-status";
import { db } from "@/lib/db";
import { normalizeEmail } from "@/lib/import";

// One message for both cases, so nobody can find out which references exist.
const NOT_FOUND = "We couldn't find an order with that reference and email.";

// POST keeps the email address out of URLs and server logs.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const reference: unknown = body?.reference;
  const email: unknown = body?.email;

  if (typeof reference !== "string" || typeof email !== "string" || !reference.trim() || !email.trim()) {
    return Response.json({ error: "Enter your order reference and email." }, { status: 400 });
  }

  const order = await db.order.findUnique({
    where: { reference: reference.trim().toUpperCase() },
    // `select` reads only these columns, so internal ones never leave the database.
    select: {
      reference: true,
      email: true,
      service: true,
      receivedOn: true,
      stage: true,
      holdMessage: true,
    },
  });

  if (!order || order.email !== normalizeEmail(email)) {
    return Response.json({ error: NOT_FOUND }, { status: 404 });
  }
  return Response.json(toCustomerStatus(order, TODAY));
}
