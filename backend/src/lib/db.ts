import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function makeClient() {
  // Pooled (PgBouncer) string for app traffic; schema changes use the direct one (prisma.config.ts).
  const url = process.env.DATABASE_URL ?? "";
  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString: url.replace("sslmode=require", "sslmode=verify-full"),
      connectionTimeoutMillis: 15_000, // a suspended Neon compute needs a moment to wake
      // Opening a connection takes about a second, and pg drops idle ones after 10s by default. In a call the
      // tools run further apart than that, so every one of them would wait. Not longer than this: connections idle
      // for 90s or more were found dead (ECONNRESET) on the next query.
      idleTimeoutMillis: 30_000,
      keepAlive: true,
    }),
  });
}

export const prisma = globalForPrisma.prisma ?? makeClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/** True when an error is a unique-constraint violation (double booking race). */
export function isUniqueViolation(e: unknown): boolean {
  const err = e as { code?: string; message?: string } | null;
  return err?.code === "P2002" || /duplicate key value violates unique constraint/i.test(err?.message ?? "");
}
