import { prisma } from "../lib/prisma";
import type { IUserRepository, UserEntity } from "../types";

class UserRepository implements IUserRepository {
  async findById(id: string): Promise<UserEntity | null> {
    return prisma.user.findUnique({ where: { id } });
  }
}

export const userRepository: IUserRepository = new UserRepository();
