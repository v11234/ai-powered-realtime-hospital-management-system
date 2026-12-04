import type { Request, Response, NextFunction } from "express";
import { resolveMongoUser } from "../lib/auth";

export type Role =
  | "all"
  | "superadmin"
  | "admin"
  | "doctor"
  | "nurse"
  | "pharmacist"
  | "lab_tech"
  | "patient";

export const checkRole = (allowedRoles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = (req as any).user || (await resolveMongoUser(req));

      if (!user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const userRole = user.role as Role;
      const isAllowed =
        allowedRoles.includes("all") ||
        allowedRoles.includes(userRole) ||
        (userRole === "superadmin" && allowedRoles.includes("admin"));

      if (!isAllowed) {
        return res
          .status(403)
          .json({ message: "Forbidden: Insufficient Permissions" });
      }

      (req as any).user = user;
      next();
    } catch (error) {
      console.error("Error checking role:", error);
      res.status(500).json({ message: "Server error" });
    }
  };
};
