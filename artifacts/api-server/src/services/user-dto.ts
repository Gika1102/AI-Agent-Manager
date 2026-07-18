import type { Role, UserStatus } from "../enums";
import type { UserEntity } from "../types";

/** Public representation of a user — never includes the password hash. */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  department: string;
  status: UserStatus;
  lastLogin: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Strips the password hash before a user is returned over the API. */
export function toPublicUser(user: UserEntity): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as Role,
    department: user.department,
    status: user.status as UserStatus,
    lastLogin: user.lastLogin,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
