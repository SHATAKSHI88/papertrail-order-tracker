import rows from "../data/orders.json";
import { db } from "../src/lib/db";
import { prepareOrders } from "../src/lib/import";

async function main() {
  for (const order of prepareOrders(rows)) {
    // upsert = "update if it exists, otherwise create".
    // The empty update means an existing order is never touched.
    await db.order.upsert({
      where: { reference: order.reference },
      update: {},
      create: order,
    });
  }
  console.log(`Seed done: ${await db.order.count()} orders in the database.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
