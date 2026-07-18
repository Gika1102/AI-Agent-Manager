import { prisma } from "../lib/prisma";
import type { IRefreshTokenRepository, RefreshTokenEntity } from "../types";

class RefreshTokenRepository implements IRefreshTokenRepository {
  async create(data: {
    id: string;
    token: string;
    userId: string;
    expiresAt: Date;
  }): Promise<RefreshTokenEntity> {
    return prisma.refreshToken.create({ data });
  }

  async findByToken(token: string): Promise<RefreshTokenEntity | null> {
    return prisma.refreshToken.findUnique({ where: { token } });
  }

  async revokeByToken(token: string): Promise<void> {
    // deleteMany avoids throwing when the token is already gone (idempotent logout).
    await prisma.refreshToken.deleteMany({ where: { token } });
  }

  async revokeByUser(userId: string): Promise<void> {
    await prisma.refreshToken.deleteMany({ where: { userId } });
  }

  async purgeExpired(now: Date = new Date()): Promise<number> {
    const { count } = await prisma.refreshToken.deleteMany({
      where: { expiresAt: { lt: now } },
    });
    return count;
  }
}

export const refreshTokenRepository: IRefreshTokenRepository =
  new RefreshTokenRepository();
