import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../../prisma/generated/prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

export function getDb() {
  if (globalThis.__prisma) return globalThis.__prisma;

  const adapter = new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL || "file:./dev.db",
  });

  const prisma = new PrismaClient({ adapter });
  globalThis.__prisma = prisma;
  return prisma;
}

