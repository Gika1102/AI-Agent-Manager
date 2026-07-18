import { Router } from "express";
import { healthController } from "../controllers/health.controller";

const router: Router = Router();

// Public — used by the deployment health check. No RBAC.
router.get("/", healthController.check);

export default router;
