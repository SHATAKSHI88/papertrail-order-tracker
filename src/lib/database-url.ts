// Used by both the Prisma command-line tool and the app.
// Tests set DATABASE_URL to use a temporary database instead of dev.db.
export const DATABASE_URL = process.env.DATABASE_URL ?? "file:./dev.db";
