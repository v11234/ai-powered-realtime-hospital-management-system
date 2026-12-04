import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { checkRole } from "../middleware/checkRole";
import {
  getMedications,
  createMedication,
  updateMedicationStock,
  getPrescriptions,
  createPrescription,
  dispensePrescription,
} from "../controllers/pharmacy";

const pharmacyRouter = Router();

pharmacyRouter.get(
  "/medications",
  requireAuth,
  checkRole(["admin", "pharmacist", "doctor"]),
  getMedications,
);
pharmacyRouter.post(
  "/medications",
  requireAuth,
  checkRole(["admin", "pharmacist"]),
  createMedication,
);
pharmacyRouter.put(
  "/medications/:id",
  requireAuth,
  checkRole(["admin", "pharmacist"]),
  updateMedicationStock,
);

pharmacyRouter.get(
  "/prescriptions",
  requireAuth,
  checkRole(["admin", "pharmacist", "doctor"]),
  getPrescriptions,
);
pharmacyRouter.post(
  "/prescriptions",
  requireAuth,
  checkRole(["admin", "doctor"]),
  createPrescription,
);
pharmacyRouter.post(
  "/prescriptions/:id/dispense",
  requireAuth,
  checkRole(["admin", "pharmacist"]),
  dispensePrescription,
);

export default pharmacyRouter;
