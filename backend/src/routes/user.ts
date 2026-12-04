import express from "express";

const userRouter = express.Router();

import {
  fetchAllUsers,
  getUserById,
  updateUser,
  admitPatient,
  createUser,
  banUser,
  unbanUser,
  deleteUser,
} from "../controllers/user";
import { requireAuth } from "../middleware/auth";
import { checkRole } from "../middleware/checkRole";

userRouter.get(
  "/",
  requireAuth,
  checkRole(["admin", "doctor", "nurse", "pharmacist", "lab_tech"]),
  fetchAllUsers,
);
userRouter.get(
  "/doctors",
  requireAuth,
  checkRole(["admin", "doctor", "nurse", "patient"]),
  async (req, res) => {
    req.query.role = "doctor";
    req.query.limit = "100";
    return fetchAllUsers(req, res);
  },
);
userRouter.post(
  "/",
  requireAuth,
  checkRole(["admin", "doctor", "nurse"]),
  createUser,
);
userRouter.put(
  "/update/:id",
  requireAuth,
  //   allowed roles: admin, doctor, nurse
  checkRole(["admin", "doctor", "nurse"]),
  updateUser,
);

// only admin and medical staff can update patient profiles
userRouter.get("/profile/:id", requireAuth, getUserById);
// test admit
userRouter.post(
  "/:id/admit",
  requireAuth,
  checkRole(["admin", "doctor", "nurse"]),
  admitPatient,
);
userRouter.post("/:id/ban", requireAuth, checkRole(["admin"]), banUser);
userRouter.post("/:id/unban", requireAuth, checkRole(["admin"]), unbanUser);
userRouter.delete("/:id", requireAuth, checkRole(["admin"]), deleteUser);

// if :id route is first, it will catch all routes including /update/:id, so we need to put it after the /update/:id route
export default userRouter;
