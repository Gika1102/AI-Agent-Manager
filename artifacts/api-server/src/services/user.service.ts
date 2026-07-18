import { randomUUID } from "node:crypto";
import { userRepository } from "../repositories/user.repository";
import { auditService, type AuditService } from "./audit.service";
import { AppError } from "../utils/http-error";
import { ERROR_MESSAGES } from "../constants";
import { AuditAction, UserStatus, type Role } from "../enums";
import { hashPassword } from "../utils/password";
import { newCorrelationId } from "../utils/telemetry";
import { toPublicUser, type PublicUser } from "./user-dto";
import type { Actor, IUserRepository, UpdateUserData } from "../types";

/** Request metadata attached to user-management audit events. */
export interface UserMeta {
  ipAddress?: string;
  userAgent?: string;
}

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role: Role;
  department?: string;
  status?: UserStatus;
}

export interface UpdateUserInput {
  name?: string;
  email?: string;
  password?: string;
  role?: Role;
  department?: string;
  status?: UserStatus;
}

/**
 * User directory management. Every mutation is audited. RBAC is enforced at the
 * route layer via the centralized permission matrix, so this service assumes an
 * authorized caller and focuses on the domain logic.
 */
export class UserService {
  constructor(
    private readonly users: IUserRepository = userRepository,
    private readonly audit: AuditService = auditService,
  ) {}

  async list(): Promise<PublicUser[]> {
    const users = await this.users.findAll();
    return users.map(toPublicUser);
  }

  async getById(id: string): Promise<PublicUser> {
    const user = await this.users.findById(id);
    if (!user) {
      throw AppError.notFound(ERROR_MESSAGES.USER_NOT_FOUND, "User Not Found");
    }
    return toPublicUser(user);
  }

  async create(
    input: CreateUserInput,
    actor: Actor,
    meta: UserMeta = {},
  ): Promise<PublicUser> {
    const email = input.email.toLowerCase().trim();
    const existing = await this.users.findByEmail(email);
    if (existing) {
      throw AppError.conflict(ERROR_MESSAGES.EMAIL_IN_USE);
    }

    const created = await this.users.create({
      id: randomUUID(),
      name: input.name,
      email,
      passwordHash: await hashPassword(input.password),
      role: input.role,
      department: input.department ?? "",
      status: input.status ?? UserStatus.ACTIVE,
    });

    await this.audit.record({
      actor,
      target: `user:${created.id}`,
      action: AuditAction.USER_CREATED,
      reason: `Created user ${created.email} (${created.role}).`,
      correlationId: newCorrelationId(),
      ...meta,
    });

    return toPublicUser(created);
  }

  async update(
    id: string,
    input: UpdateUserInput,
    actor: Actor,
    meta: UserMeta = {},
  ): Promise<PublicUser> {
    const existing = await this.users.findById(id);
    if (!existing) {
      throw AppError.notFound(ERROR_MESSAGES.USER_NOT_FOUND, "User Not Found");
    }

    const data: UpdateUserData = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.email !== undefined) {
      const email = input.email.toLowerCase().trim();
      if (email !== existing.email) {
        const clash = await this.users.findByEmail(email);
        if (clash) throw AppError.conflict(ERROR_MESSAGES.EMAIL_IN_USE);
      }
      data.email = email;
    }
    if (input.role !== undefined) data.role = input.role;
    if (input.department !== undefined) data.department = input.department;
    if (input.status !== undefined) data.status = input.status;
    if (input.password !== undefined) {
      data.passwordHash = await hashPassword(input.password);
    }

    const updated = await this.users.update(id, data);

    const changed = Object.keys(data)
      .map((k) => (k === "passwordHash" ? "password" : k))
      .join(", ");
    await this.audit.record({
      actor,
      target: `user:${updated.id}`,
      action: AuditAction.USER_UPDATED,
      reason: `Updated user ${updated.email}${changed ? ` (fields: ${changed})` : ""}.`,
      correlationId: newCorrelationId(),
      ...meta,
    });

    return toPublicUser(updated);
  }

  async remove(id: string, actor: Actor, meta: UserMeta = {}): Promise<void> {
    const existing = await this.users.findById(id);
    if (!existing) {
      throw AppError.notFound(ERROR_MESSAGES.USER_NOT_FOUND, "User Not Found");
    }

    await this.users.delete(id);

    await this.audit.record({
      actor,
      target: `user:${id}`,
      action: AuditAction.USER_DELETED,
      reason: `Deleted user ${existing.email} (${existing.role}).`,
      correlationId: newCorrelationId(),
      ...meta,
    });
  }
}

export const userService = new UserService();
