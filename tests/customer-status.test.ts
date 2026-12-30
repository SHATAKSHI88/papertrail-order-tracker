import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createTempDb } from "./temp-db";

const { db, cleanUp } = await createTempDb();
const { POST } = await import("@/app/api/status/route");

// An APOSTILLE received on 4 Jan is due on 13 Jan. Today is 11 Jan.
const base = {
  reference: "PT-1",
  customerName: "Test Customer",
  email: "test@example.com",
  service: "APOSTILLE",
  receivedOn: "2027-01-04",
  stage: "SUBMITTED",
  stageSince: "2027-01-08",
  neededBy: "2027-01-12",
  possibleDuplicate: true,
} as const;

const expected = {
  reference: "PT-1",
  service: "Apostille",
  status: "Your application is submitted",
  message: "We are waiting for your document to be issued.",
  timing: "Expected by Wed 13 Jan 2027.",
};

beforeEach(async () => {
  await db.orderEvent.deleteMany();
  await db.order.deleteMany();
  await db.order.create({ data: base });
});

afterAll(cleanUp);

const update = (data: object) => db.order.update({ where: { reference: "PT-1" }, data });

function ask(body: unknown) {
  return POST(new Request("http://test", { method: "POST", body: JSON.stringify(body) }));
}
const lookUp = () => ask({ reference: "PT-1", email: "test@example.com" }).then((r) => r.json());

describe("customer status response", () => {
  // toEqual fails if a field is missing, changed or added.
  it("returns exactly these fields", async () => {
    expect(await lookUp()).toEqual(expected);
  });

  it("hides the internal reason, staff names and history", async () => {
    await update({ stage: "ON_HOLD", heldFrom: "SUBMITTED", holdReason: "SECRET reason" });
    await db.orderEvent.create({
      data: {
        orderReference: "PT-1",
        action: "HOLD",
        fromStage: "SUBMITTED",
        toStage: "ON_HOLD",
        reason: "SECRET reason",
        actor: "SECRET name",
        onDate: "2027-01-11",
      },
    });

    expect(await lookUp()).toEqual({
      ...expected,
      status: "Your order is paused",
      message: "We are looking into something on your order. Our team may contact you.",
    });
  });

  it("shows the hold message when there is one", async () => {
    await update({ stage: "ON_HOLD", heldFrom: "SUBMITTED", holdMessage: "Please send a new scan." });
    expect((await lookUp()).message).toBe("Please send a new scan.");
  });

  it("still shows the date on the due day", async () => {
    await update({ receivedOn: "2026-12-31" }); // due 11 Jan
    expect((await lookUp()).timing).toBe("Expected by Mon 11 Jan 2027.");
  });

  it("does not show a passed date", async () => {
    await update({ receivedOn: "2026-12-30" }); // due 8 Jan
    expect((await lookUp()).timing).toBe("This is taking longer than expected.");
  });

  it("has no timing once delivered", async () => {
    await update({ stage: "DELIVERED", receivedOn: "2026-12-30" });
    expect(await lookUp()).toEqual({
      ...expected,
      status: "Delivered",
      message: "Your order is complete.",
      timing: null,
    });
  });
});

describe("looking up an order", () => {
  it("ignores capitals and spaces", async () => {
    const response = await ask({ reference: " pt-1 ", email: " Test@Example.com " });
    expect(response.status).toBe(200);
  });

  it("gives the same error for a wrong reference and a wrong email", async () => {
    const wrongReference = await ask({ reference: "PT-9", email: "test@example.com" });
    const wrongEmail = await ask({ reference: "PT-1", email: "other@example.com" });

    expect([wrongReference.status, wrongEmail.status]).toEqual([404, 404]);
    const body = await wrongReference.json();
    expect(await wrongEmail.json()).toEqual(body);
    expect(Object.keys(body)).toEqual(["error"]);
  });

  it.each([null, {}, { reference: "PT-1" }, { reference: "PT-1", email: "  " }, { reference: 1, email: 2 }])(
    "rejects %j",
    async (body) => {
      expect((await ask(body)).status).toBe(400);
    },
  );
});
