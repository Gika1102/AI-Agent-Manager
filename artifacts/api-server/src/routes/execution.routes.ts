import { Router } from "express";
import {
  CreateExecutionBody,
  GetExecutionParams,
  ListExecutionsQueryParams,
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

export default router;
