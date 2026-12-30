import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Gives a test file its own empty database, so dev.db is never touched.
// Call this before importing anything that uses the database.
export async function createTempDb() {
  const folder = mkdtempSync(join(tmpdir(), "papertrail-"));
  process.env.DATABASE_URL = `file:${join(folder, "test.db")}`;
  const { db } = await import("@/lib/db");

  // Create the tables by running our migration files.
  const migrations = "prisma/migrations";
  for (const entry of readdirSync(migrations, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const sql = readFileSync(join(migrations, entry.name, "migration.sql"), "utf8");
    for (const statement of sql.split(";").filter((part) => part.trim())) {
      await db.$executeRawUnsafe(statement);
    }
  }

  async function cleanUp() {
    await db.$disconnect();
    rmSync(folder, { recursive: true, force: true });
  }

  return { db, cleanUp };
}
