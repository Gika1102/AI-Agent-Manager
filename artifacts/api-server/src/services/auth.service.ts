import { userRepository } from "../repositories/user.repository";
import { refreshTokenRepository } from "../repositories/refresh-token.repository";
import { auditService, type AuditService } from "./audit.service";
import { AppError } from "../utils/http-error";
import { ERROR_MESSAGES } from "../constants";
import { AuditAction, Permission, Role, UserStatus } from "../enums";
import { permissionsForRole, redirectForRole } from "../config/permissions";
import { verifyPassword } from "../utils/password";
import { signAccessToken, createRefreshToken } from "../utils/tokens";
import { newCorrelationId } from "../utils/telemetry";
import { toPublicUser, type PublicUser } from "./user-dto";
import type {
  Actor,
  IRefreshTokenRepository,
  IUserRepository,
  UserEntity,
} from "../types";

/** Request metadata attached to auth audit events. */
export interface AuthMeta {
  ipAddress?: string;
  userAgent?: string;
}

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  user: PublicUser;
  permissions: Permission[];
  redirect: string;
}

export interface RefreshResult {
  accessToken: string;
  refreshToken: string;
}

/** Shape returned by GET /auth/me — profile plus role-derived RBAC context. */
export interface MeResult {
  user: PublicUser;
  permissions: Permission[];
  redirect: string;
}

/**
 * Authentication orchestration: credential verification, JWT access tokens,
 * rotating refresh tokens, logout and current-user retrieval. Every login
 * (success and failure), refresh and logout is audited through the shared trail.
 */
export class AuthService {
  constructor(
    private readonly users: IUserRepository = userRepository,
    private readonly tokens: IRefreshTokenRepository = refreshTokenRepository,
    private readonly audit: AuditService = auditService,
  ) {}

  async login(
    input: { email: string; password: string },
    meta: AuthMeta = {},
  ): Promise<LoginResult> {
    const correlationId = newCorrelationId();
    const email = input.email.toLowerCase().trim();
    const user = await this.users.findByEmail(email);

    const valid =
      user !== null && (await verifyPassword(input.password, user.passwordHash));

    if (!user || !valid || user.status !== UserStatus.ACTIVE) {
      await this.audit.record({
        actorLabel: user ? `${user.name} (${user.role})` : email,
        target: `user:${email}`,
        action: AuditAction.LOGIN_FAILURE,
        reason:
          user && user.status !== UserStatus.ACTIVE
            ? ERROR_MESSAGES.ACCOUNT_DISABLED
            : ERROR_MESSAGES.INVALID_CREDENTIALS,
        correlationId,
        ...meta,
      });
      // Spec error shape: 401 { "error": "Invalid credentials" }.
      throw AppError.unauthorized(
        ERROR_MESSAGES.INVALID_CREDENTIALS,
        ERROR_MESSAGES.INVALID_CREDENTIALS,
      );
    }

    const accessToken = this.issueAccessToken(user);
    const refresh = createRefreshToken();
    await this.tokens.create({
      id: refresh.id,
      token: refresh.token,
      userId: user.id,
      expiresAt: refresh.expiresAt,
    });
    await this.users.updateLastLogin(user.id, new Date());

    await this.audit.record({
      actor: this.toActor(user),
      target: `user:${user.id}`,
      action: AuditAction.LOGIN_SUCCESS,
      reason: "Login successful.",
      correlationId,
      ...meta,
    });

    const role = user.role as Role;
    return {
      accessToken,
      refreshToken: refresh.token,
      user: toPublicUser(user),
      permissions: permissionsForRole(role),
      redirect: redirectForRole(role),
    };
  }

  async refresh(
    input: { refreshToken: string },
    meta: AuthMeta = {},
  ): Promise<RefreshResult> {
    const correlationId = newCorrelationId();
    const stored = await this.tokens.findByToken(input.refreshToken);

    if (!stored || stored.expiresAt.getTime() <= Date.now()) {
      if (stored) await this.tokens.revokeByToken(stored.token);
      await this.audit.record({
        actorLabel: "anonymous",
        target: "refresh_token",
        action: AuditAction.LOGIN_FAILURE,
        reason: ERROR_MESSAGES.INVALID_REFRESH_TOKEN,
        correlationId,
        ...meta,
      });
      throw AppError.unauthorized(ERROR_MESSAGES.INVALID_REFRESH_TOKEN);
    }

    const user = await this.users.findById(stored.userId);
    if (!user || user.status !== UserStatus.ACTIVE) {
      await this.tokens.revokeByToken(stored.token);
      throw AppError.unauthorized(ERROR_MESSAGES.INVALID_REFRESH_TOKEN);
    }

    // Rotate: invalidate the presented token and mint a fresh pair.
    await this.tokens.revokeByToken(stored.token);
    const accessToken = this.issueAccessToken(user);
    const refresh = createRefreshToken();
    await this.tokens.create({
      id: refresh.id,
      token: refresh.token,
      userId: user.id,
      expiresAt: refresh.expiresAt,
    });

    await this.audit.record({
      actor: this.toActor(user),
      target: `user:${user.id}`,
      action: AuditAction.TOKEN_REFRESH,
      reason: "Access token refreshed.",
      correlationId,
      ...meta,
    });

    return { accessToken, refreshToken: refresh.token };
  }

  async logout(
    input: { refreshToken: string },
    actor: Actor,
    meta: AuthMeta = {},
  ): Promise<void> {
    await this.tokens.revokeByToken(input.refreshToken);
    await this.audit.record({
      actor,
      target: `user:${actor.id}`,
      action: AuditAction.LOGOUT,
      reason: "Logout — refresh token revoked.",
      correlationId: newCorrelationId(),
      ...meta,
    });
  }

  async me(userId: string): Promise<MeResult> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw AppError.unauthorized(ERROR_MESSAGES.INVALID_TOKEN);
    }
    const role = user.role as Role;
    return {
      user: toPublicUser(user),
      permissions: permissionsForRole(role),
      redirect: redirectForRole(role),
    };
  }

  private issueAccessToken(user: UserEntity): string {
    return signAccessToken({
      userId: user.id,
      name: user.name,
      email: user.email,
      role: user.role as Role,
      department: user.department,
    });
  }

  private toActor(user: UserEntity): Actor {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as Role,
      department: user.department,
    };
  }
}

export const authService = new AuthService();
