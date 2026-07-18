import { Router } from "express";
import { authController } from "../controllers/auth.controller";
import { validate } from "../middleware/validate";
import { authenticate } from "../middleware/auth";
import { loginRateLimitMiddleware } from "../middleware/security";
import { asyncHandler } from "../utils/async-handler";
import { LoginBody, RefreshBody, LogoutBody } from "../validators/auth.validators";

const router: Router = Router();

// Public — stricter rate limit on the credential-checking endpoint.
router.post(
  "/login",
  loginRateLimitMiddleware(),
  validate({ body: LoginBody }),
  asyncHandler(authController.login),
);

// Public — exchanges a valid refresh token for a fresh access token.
router.post(
  "/refresh",
  validate({ body: RefreshBody }),
  asyncHandler(authController.refresh),
);

// Authenticated — revokes the presented refresh token.
router.post(
  "/logout",
  authenticate(),
  validate({ body: LogoutBody }),
  asyncHandler(authController.logout),
);

// Authenticated — returns the current user.
router.get("/me", authenticate(), asyncHandler(authController.me));

export default router;
