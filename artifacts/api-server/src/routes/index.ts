import { Router } from "express";
import { resolveActor } from "../middleware/rbac";
import healthRoutes from "./health.routes";
import authRoutes from "./auth.routes";
import userRoutes from "./user.routes";
import agentRoutes from "./agent.routes";
import executionRoutes from "./execution.routes";
import policyRoutes from "./policy.routes";
import dashboardRoutes from "./dashboard.routes";
import auditRoutes from "./audit.routes";
import testRecordRoutes from "./test-record.routes";

const router: Router = Router();

// Public health endpoint (deployment health check) — no RBAC.
router.use("/healthz", healthRoutes);

// JWT-authenticated auth + user-management routes. These resolve identity from
// the bearer access token (via the authenticate middleware inside each router)
// and deliberately bypass the legacy header-based resolveActor resolver.
router.use("/auth", authRoutes);
router.use("/users", userRoutes);

// Everything below resolves the acting identity from the request header
// (backward-compatible simulated identity for the existing governance routes).
router.use(resolveActor());

router.use("/agents", agentRoutes);
router.use("/executions", executionRoutes);
router.use("/policies", policyRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/audit", auditRoutes);
router.use("/test-records", testRecordRoutes);

export default router;
