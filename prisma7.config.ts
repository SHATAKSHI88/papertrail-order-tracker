// Settings for the Prisma command-line tool (Prisma 7).
import { defineConfig } from "prisma/config";
import { DATABASE_URL } from "./src/lib/database-url";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: { url: DATABASE_URL },
});
