import type { AuditEvent as PrismaAuditEvent } from "@prisma/client";
import { prisma } from "../lib/prisma";
import type { AuditEventEntity, IAuditRepository } from "../types";

class AuditRepository implements IAuditRepository {
  async create(
    data: Omit<PrismaAuditEvent, "id" | "timestamp">,
  ): Promise<AuditEventEntity> {
    return prisma.auditEvent.create({ data });
  }

  async findAll(limit = 100): Promise<AuditEventEntity[]> {
    return prisma.auditEvent.findMany({
      orderBy: { timestamp: "desc" },
      take: limit,
    });
  }
}

export const auditRepository: IAuditRepository = new AuditRepository();
