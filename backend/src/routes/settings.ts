import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { checkRole } from "../middleware/checkRole";
import { getSettings, updateSettings } from "../controllers/settings";

const settingsRouter = Router();

settingsRouter.get("/", requireAuth, checkRole(["admin"]), getSettings);
settingsRouter.put("/", requireAuth, checkRole(["admin"]), updateSettings);

export default settingsRouter;
