import { z } from "zod";

/**
 * Local Zod request schemas for the auth endpoints. Kept independent of the
 * generated @workspace/api-zod contract so the auth module has no dependency on
 * that package's build state.
 */
export const LoginBody = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const RefreshBody = z.object({
  refreshToken: z.string().min(1),
});

export const LogoutBody = z.object({
  refreshToken: z.string().min(1),
});
