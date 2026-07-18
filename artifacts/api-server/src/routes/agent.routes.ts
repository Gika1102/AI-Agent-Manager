import { Router } from "express";
import {
  GetAgentParams,
  ListAgentExecutionsParams,
  UpdateAgentStatusParams,
  UpdateAgentStatusBody,
} from "@workspace/api-zod";
import { agentController } from "../controllers/agent.controller";
import { validate } from "../middleware/validate";
import { requirePermission } from "../middleware/rbac";
import { asyncHandler } from "../utils/async-handler";
import { Permission } from "../enums";

const router: Router = Router();

router.get(
  "/",
  requirePermission(Permission.AGENTS_READ),
  asyncHandler(agentController.list),
);

router.get(
  "/:id",
  requirePermission(Permission.AGENTS_READ),
  validate({ params: GetAgentParams }),
  asyncHandler(agentController.getById),
);

router.patch(
  "/:id/status",
  requirePermission(Permission.AGENTS_CONTROL),
  validate({ params: UpdateAgentStatusParams, body: UpdateAgentStatusBody }),
  asyncHandler(agentController.updateStatus),
);

router.get(
  "/:id/executions",
  requirePermission(Permission.EXECUTIONS_READ),
  validate({ params: ListAgentExecutionsParams }),
  asyncHandler(agentController.listExecutions),
);

export default router;
