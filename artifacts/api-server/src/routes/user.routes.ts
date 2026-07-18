import { Router } from "express";
import { userController } from "../controllers/user.controller";
import { validate } from "../middleware/validate";
import { authenticate } from "../middleware/auth";
import { requirePermission } from "../middleware/rbac";
import { asyncHandler } from "../utils/async-handler";
import { Permission } from "../enums";
import {
  UserIdParams,
  CreateUserBody,
  UpdateUserBody,
} from "../validators/user.validators";

const router: Router = Router();

// Every user route is JWT-authenticated (bypassing the legacy header resolver).
router.use(authenticate());

router.get(
  "/",
  requirePermission(Permission.USERS_READ),
  asyncHandler(userController.list),
);

router.get(
  "/:id",
  requirePermission(Permission.USERS_READ),
  validate({ params: UserIdParams }),
  asyncHandler(userController.getById),
);

router.post(
  "/",
  requirePermission(Permission.USERS_WRITE),
  validate({ body: CreateUserBody }),
  asyncHandler(userController.create),
);

router.put(
  "/:id",
  requirePermission(Permission.USERS_WRITE),
  validate({ params: UserIdParams, body: UpdateUserBody }),
  asyncHandler(userController.update),
);

router.delete(
  "/:id",
  requirePermission(Permission.USERS_WRITE),
  validate({ params: UserIdParams }),
  asyncHandler(userController.remove),
);

export default router;
