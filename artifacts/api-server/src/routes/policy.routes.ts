import { Router } from "express";
import { policyController } from "../controllers/policy.controller";
import { requirePermission } from "../middleware/rbac";
import { asyncHandler } from "../utils/async-handler";
import { Permission } from "../enums";

const router: Router = Router();

router.get(
  "/",
  requirePermission(Permission.POLICIES_READ),
  asyncHandler(policyController.list),
);

export default router;
