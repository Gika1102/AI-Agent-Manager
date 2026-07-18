import { Router } from "express";
import { dashboardController } from "../controllers/dashboard.controller";
import { requirePermission } from "../middleware/rbac";
import { asyncHandler } from "../utils/async-handler";
import { Permission } from "../enums";

const router: Router = Router();

router.get(
  "/",
  requirePermission(Permission.DASHBOARD_READ),
  asyncHandler(dashboardController.getSummary),
);

export default router;
