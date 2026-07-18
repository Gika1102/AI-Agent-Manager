import { PrismaClient } from "@prisma/client";
import { config } from "../config";

/**
 * Single shared Prisma client. This is the only place a PrismaClient is
 * constructed; repositories consume it and nothing else touches Prisma.
 */
export const prisma = new PrismaClient({
  datasources: { db: { url: config.databaseUrl } },
  log: config.isProduction ? ["error"] : ["error", "warn"],
});
