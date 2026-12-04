import type { Request, Response, NextFunction } from "express";
import { resolveMongoUser } from "../lib/auth";

export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = await resolveMongoUser(req);

    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (user.banned) {
      return res.status(403).json({ message: "Account is banned" });
    }

    (req as any).user = user;
    next();
  } catch (error) {
    console.error("Authentication error:", error);
    res.status(401).json({ message: "Unauthorized" });
  }
};
