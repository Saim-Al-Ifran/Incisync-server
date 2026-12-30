import type { Response, NextFunction } from "express";
import type { AuthRequest } from "../modules/auth/auth.middleware";
import {prisma} from "../lib/prisma";

export const authorize = (...roles: string[]) => {
  return async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ) => {
    try {
      if (!req.userId) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      const user = await prisma.user.findUnique({
        where: {
          id: req.userId,
        },
        select: {
          role: true,
        },
      });

      if (!user) {
        return res.status(401).json({
          success: false,
          message: "User not found",
        });
      }

      if (!roles.includes(user.role)) {
        return res.status(403).json({
          success: false,
          message: "Forbidden: Insufficient permissions",
        });
      }

      next();

    } catch (error) {
      next(error);
    }
  };
};