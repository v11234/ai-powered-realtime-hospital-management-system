import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { checkRole } from "../middleware/checkRole";
import {
  clinicalAssistantChat,
  runInstantTriage,
  analyzeLabWithAI,
} from "../controllers/ai";

const aiRouter = Router();

aiRouter.post(
  "/chat",
  requireAuth,
  checkRole(["admin", "doctor", "nurse", "pharmacist", "lab_tech"]),
  clinicalAssistantChat,
);
aiRouter.post(
  "/triage/:patientId",
  requireAuth,
  checkRole(["admin", "doctor", "nurse"]),
  runInstantTriage,
);
aiRouter.post(
  "/analyze-lab/:labResultId",
  requireAuth,
  checkRole(["admin", "doctor", "lab_tech"]),
  analyzeLabWithAI,
);

export default aiRouter;
