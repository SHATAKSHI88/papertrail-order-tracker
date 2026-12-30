import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

// A throwaway database. This must be set before the database code is imported.
const folder = mkdtempSync(join(tmpdir(), "papertrail-"));
process.env.DATABASE_URL = `file:${join(folder, "test.db")}`;

const { db } = await import("@/lib/db");
const { POST } = await import("@/app/api/orders/[reference]/actions/route");

// Create the tables by running our migration files.
beforeAll(async () => {
  const migrations = "prisma/migrations";
  for (const entry of readdirSync(migrations, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const sql = readFileSync(join(migrations, entry.name, "migration.sql"), "utf8");
    for (const statement of sql.split(";").filter((part) => part.trim())) {
      await db.$executeRawUnsafe(statement);
    }
  }
});

// Every test starts with one RECEIVED order and no history.
beforeEach(async () => {
  await db.orderEvent.deleteMany();
  await db.order.deleteMany();
  await db.order.create({
    data: {
      reference: "T-1",
      customerName: "Test",
      email: "test@example.com",
      service: "APOSTILLE",
      receivedOn: "2027-01-04",
      stage: "RECEIVED",
      stageSince: "2027-01-04",
    },
  });
});

afterAll(async () => {
  await db.$disconnect();
  rmSync(folder, { recursive: true, force: true });
});

const advance = { actor: "Ravi", type: "ADVANCE", expectedStage: "RECEIVED", to: "DOCS_CHECKED" };
const hold = { actor: "Ravi", type: "HOLD", expectedStage: "RECEIVED", reason: "Blurry scan" };

function send(body: unknown, reference = "T-1") {
  const request = new Request("http://test", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  return POST(request, { params: Promise.resolve({ reference }) });
}

async function expectUnchanged() {
  const order = await db.order.findUniqueOrThrow({ where: { reference: "T-1" } });
  expect(order.stage).toBe("RECEIVED");
  expect(await db.orderEvent.count()).toBe(0);
}

describe("invalid requests change nothing", () => {
  it.each([
    ["broken JSON", "{oops", 400],
    ["a null body", "null", 400],
    ["no actor", { ...advance, actor: undefined }, 400],
    ["a blank actor", { ...advance, actor: "  " }, 400],
    ["an unknown type", { ...advance, type: "DELETE" }, 400],
    ["no expected stage", { ...advance, expectedStage: undefined }, 400],
    ["an unknown target", { ...advance, to: "FINISHED" }, 400],
    ["a numeric reason", { ...hold, reason: 5 }, 400],
    ["a numeric message", { ...hold, holdMessage: 5 }, 400],
    ["a skipped stage", { ...advance, to: "SUBMITTED" }, 422],
    ["a hold without a reason", { ...hold, reason: undefined }, 422],
    ["a blank reason", { ...hold, reason: "   " }, 422],
    ["resume when not held", { ...advance, type: "RESUME" }, 422],
    ["a stale page", { ...advance, expectedStage: "SUBMITTED", to: "ISSUED" }, 409],
  ])("rejects %s", async (_name, body, status) => {
    const response = await send(body);
    expect(response.status).toBe(status);
    await expectUnchanged();
  });

  it("returns 404 for an unknown order", async () => {
    expect((await send(advance, "NOPE")).status).toBe(404);
  });
});

describe("saving", () => {
  it("accepts only one of two requests arriving together", async () => {
    const responses = await Promise.all([send(advance), send(hold)]);
    expect(responses.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await db.orderEvent.count()).toBe(1);
  });

  it("keeps the hold text in history after resuming", async () => {
    await send({ ...hold, holdMessage: "Please send a clearer scan" });
    await send({ actor: "Meera", type: "RESUME", expectedStage: "ON_HOLD" });

    const order = await db.order.findUniqueOrThrow({ where: { reference: "T-1" } });
    expect(order).toMatchObject({ stage: "RECEIVED", holdReason: null, holdMessage: null });
    const last = await db.orderEvent.findFirstOrThrow({ orderBy: { id: "desc" } });
    expect(last).toMatchObject({
      actor: "Meera",
      action: "RESUME",
      reason: "Blurry scan",
      holdMessage: "Please send a clearer scan",
      onDate: "2027-01-11",
    });
  });

  it("undoes the order update if the history event cannot be written", async () => {
    await db.$executeRawUnsafe(
      `CREATE TRIGGER fail_event BEFORE INSERT ON "OrderEvent" BEGIN SELECT RAISE(ABORT, 'no'); END`,
    );
    try {
      await expect(send(advance)).rejects.toThrow();
      await expectUnchanged();
    } finally {
      await db.$executeRawUnsafe("DROP TRIGGER fail_event");
    }
  });
});
