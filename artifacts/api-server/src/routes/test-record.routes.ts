import { Router } from "express";
import { testRecordController } from "../controllers/test-record.controller";
import { asyncHandler } from "../utils/async-handler";

const router: Router = Router();

// Read-only listing; no entity-specific RBAC (out of scope for the test entity).
router.get("/", asyncHandler(testRecordController.list));

export default router;
