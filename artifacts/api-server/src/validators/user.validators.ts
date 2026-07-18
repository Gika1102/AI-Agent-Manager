import { z } from "zod";
import { Role, UserStatus } from "../enums";

/** Minimum password length required by the spec. */
const password = z.string().min(8, "Password must be at least 8 characters.");

export const UserIdParams = z.object({
  id: z.string().min(1),
});

export const CreateUserBody = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password,
  role: z.nativeEnum(Role),
  department: z.string().optional(),
  status: z.nativeEnum(UserStatus).optional(),
});

export const UpdateUserBody = z
  .object({
    name: z.string().min(1).optional(),
    email: z.string().email().optional(),
    password: password.optional(),
    role: z.nativeEnum(Role).optional(),
    department: z.string().optional(),
    status: z.nativeEnum(UserStatus).optional(),
  })
  .refine((body) => Object.keys(body).length > 0, {
    message: "At least one field must be provided.",
  });
