import { randomBytes, randomUUID } from "node:crypto";
import jwt, { type SignOptions } from "jsonwebtoken";
import { config } from "../config";
import type { Role } from "../enums";

/** Claims embedded in the signed JWT access token. */
export interface AccessTokenPayload {
  userId: string;
  name: string;
  email: string;
  role: Role;
  department: string;
}

/** Signs a short-lived access token embedding the user's identity + role. */
export function signAccessToken(payload: AccessTokenPayload): string {
  const options = { expiresIn: config.accessTokenTtl } as SignOptions;
  return jwt.sign(payload, config.jwtSecret, options);
}

/** Verifies and decodes an access token. Throws if invalid or expired. */
export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, config.jwtSecret);
  if (typeof decoded === "string") {
    throw new Error("Malformed access token payload.");
  }
  const { userId, name, email, role, department } =
    decoded as jwt.JwtPayload & Partial<AccessTokenPayload>;
  if (!userId || !role) {
    throw new Error("Access token is missing required claims.");
  }
  return {
    userId,
    name: name ?? "",
    email: email ?? "",
    role: role as Role,
    department: department ?? "",
  };
}

/** Mints a new opaque refresh token (not a JWT) plus its persistence metadata. */
export function createRefreshToken(): {
  id: string;
  token: string;
  expiresAt: Date;
} {
  const token = randomBytes(48).toString("hex");
  const expiresAt = new Date(
    Date.now() + config.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
  );
  return { id: randomUUID(), token, expiresAt };
}
