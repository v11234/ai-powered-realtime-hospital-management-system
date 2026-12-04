import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { checkRole } from "../middleware/checkRole";
import {
  getAppointments,
  createAppointment,
  updateAppointmentStatus,
} from "../controllers/appointment";

const appointmentRouter = Router();

appointmentRouter.get(
  "/",
  requireAuth,
  checkRole(["admin", "doctor", "nurse", "patient"]),
  getAppointments,
);
appointmentRouter.post(
  "/",
  requireAuth,
  checkRole(["admin", "doctor", "nurse", "patient"]),
  createAppointment,
);
appointmentRouter.put(
  "/:id/status",
  requireAuth,
  checkRole(["admin", "doctor", "nurse"]),
  updateAppointmentStatus,
);

export default appointmentRouter;
