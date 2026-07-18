import { Router } from "express";
import { resolveActor } from "../middleware/rbac";
import healthRoutes from "./health.routes";
import agentRoutes from "./agent.routes";
import executionRoutes from "./execution.routes";
import policyRoutes from "./policy.routes";
import dashboardRoutes from "./dashboard.routes";
import auditRoutes from "./audit.routes";

const router: Router = Router();

// Public health endpoint (deployment health check) — no RBAC.
router.use("/healthz", healthRoutes);

// Everything below resolves the acting identity from the request header.
router.use(resolveActor());

router.use("/agents", agentRoutes);
router.use("/executions", executionRoutes);
router.use("/policies", policyRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/audit", auditRoutes);

export default router;
