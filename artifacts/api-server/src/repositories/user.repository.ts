import { prisma } from "../lib/prisma";
import type {
  CreateUserData,
  IUserRepository,
  UpdateUserData,
  UserEntity,
} from "../types";

class UserRepository implements IUserRepository {
  async findById(id: string): Promise<UserEntity | null> {
    return prisma.user.findUnique({ where: { id } });
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    return prisma.user.findUnique({ where: { email } });
  }

  async findAll(): Promise<UserEntity[]> {
    return prisma.user.findMany({ orderBy: { createdAt: "asc" } });
  }

  async create(data: CreateUserData): Promise<UserEntity> {
    return prisma.user.create({ data });
  }

  async update(id: string, data: UpdateUserData): Promise<UserEntity> {
    return prisma.user.update({ where: { id }, data });
  }

  async delete(id: string): Promise<void> {
    await prisma.user.delete({ where: { id } });
  }

  async updateLastLogin(id: string, when: Date): Promise<void> {
    await prisma.user.update({ where: { id }, data: { lastLogin: when } });
  }
}

export const userRepository: IUserRepository = new UserRepository();
