import type { Request, Response, NextFunction } from "express";

export const authorize = (...allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({
        message: "Authentication required",
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        message: "You don't have permission to access this resource",
      });
      return;
    }

    next();
  };
};

export const authorizeUserOrAdmin = (
  getTargetUserId: (req: Request) => unknown,
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({
        message: "Authentication required",
      });
      return;
    }

    const targetUserId = getTargetUserId(req);

    if (typeof targetUserId !== "string" || targetUserId.length === 0) {
      res.status(400).json({
        message: "User ID is required",
      });
      return;
    }

    if (req.user.role !== "admin" && req.user.userId !== targetUserId) {
      res.status(403).json({
        message: "You don't have permission to access this resource",
      });
      return;
    }

    next();
  };
};