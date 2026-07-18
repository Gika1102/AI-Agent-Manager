import { Router } from "express";
import { ListAuditQueryParams } from "@workspace/api-zod";
import { auditController } from "../controllers/audit.controller";
import { validate } from "../middleware/validate";
import { requirePermission } from "../middleware/rbac";
import { asyncHandler } from "../utils/async-handler";
import { Permission } from "../enums";

const router: Router = Router();

router.get(
  "/",
  requirePermission(Permission.AUDIT_READ),
  validate({ query: ListAuditQueryParams }),
  asyncHandler(auditController.list),
);

export default router;
