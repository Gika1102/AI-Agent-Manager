import bcrypt from "bcryptjs";
import { config } from "../config";

/**
 * Password hashing helpers. bcrypt is used so hashes are salted and slow by
 * design; the cost factor is centralized in config. Plain-text passwords are
 * never stored or logged.
 */
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, config.bcryptRounds);
}

export async function verifyPassword(
  plain: string,
  hash: string,
): Promise<boolean> {
  if (!hash) return false;
  return bcrypt.compare(plain, hash);
}
