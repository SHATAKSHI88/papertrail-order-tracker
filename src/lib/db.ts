import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../generated/prisma/client";
import { DATABASE_URL } from "./database-url";

function createClient() {
  // Prisma 7 talks to the database through a driver "adapter".
  const adapter = new PrismaBetterSqlite3({ url: DATABASE_URL });
  return new PrismaClient({ adapter });
}

// In development Next.js reloads files often. Keeping the client on
// globalThis stops each reload from opening another connection.
const globalForDb = globalThis as unknown as { db?: PrismaClient };

export const db = globalForDb.db ?? createClient();

if (process.env.NODE_ENV !== "production") globalForDb.db = db;
