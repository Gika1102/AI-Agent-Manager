import { Router } from "express";
import {
  ApproveExecutionBody,
  ApproveExecutionParams,
  CreateExecutionBody,
  GetExecutionParams,
  ListExecutionsQueryParams,
  RejectExecutionBody,
  RejectExecutionParams,
} from "@workspace/api-zod";
import { executionController } from "../controllers/execution.controller";
import { validate } from "../middleware/validate";
import { requirePermission } from "../middleware/rbac";
import { asyncHandler } from "../utils/async-handler";
import { Permission } from "../enums";

const router: Router = Router();

router.get(
  "/",
  requirePermission(Permission.EXECUTIONS_READ),
  validate({ query: ListExecutionsQueryParams }),
  asyncHandler(executionController.list),
);

router.post(
  "/",
  requirePermission(Permission.EXECUTIONS_CREATE),
  validate({ body: CreateExecutionBody }),
  asyncHandler(executionController.create),
);

router.get(
  "/:id",
  requirePermission(Permission.EXECUTIONS_READ),
  validate({ params: GetExecutionParams }),
  asyncHandler(executionController.getById),
);

router.post(
  "/:id/approve",
  requirePermission(Permission.EXECUTIONS_APPROVE),
  validate({ params: ApproveExecutionParams, body: ApproveExecutionBody }),
  asyncHandler(executionController.approve),
);

router.post(
  "/:id/reject",
  requirePermission(Permission.EXECUTIONS_APPROVE),
  validate({ params: RejectExecutionParams, body: RejectExecutionBody }),
  asyncHandler(executionController.reject),
);

export default router;
