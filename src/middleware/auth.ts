import type { NextFunction, Request, Response } from "express";
import { pool } from "../db.js";
import { verifyAccessToken } from "../utils/token.js";

export const auth = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({
      message: "Authentication required",
    });
    return;
  }

  const token = authHeader.slice("Bearer ".length);

  if (!token) {
    res.status(401).json({
      message: "Invalid authorization header",
    });
    return;
  }

  let decodedUser: ReturnType<typeof verifyAccessToken>;

  try {
    decodedUser = verifyAccessToken(token);
  } catch {
    res.status(401).json({
      message: "Invalid or expired token",
    });
    return;
  }

  const result = await pool.query<{ role: string; is_active: boolean }>(
    `SELECT role, is_active FROM users WHERE id = $1`,
    [decodedUser.userId],
  );
  const user = result.rows[0];

  if (!user || user.is_active !== true) {
    res.status(401).json({
      message: "Invalid or expired token",
    });
    return;
  }

  req.user = {
    ...decodedUser,
    role: user.role,
  };

  next();
};
