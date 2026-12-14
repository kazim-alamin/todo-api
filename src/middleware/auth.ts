import type { NextFunction, Request, Response } from "express";
import { pool } from "../db.js";
import { verifyAccessToken } from "../utils/token.js";

export const auth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      res.status(401).json({
        message: "Authentication required",
      });
      return;
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      res.status(401).json({
        message: "Invalid authorization header",
      });
      return;
    }

    const decodedUser = verifyAccessToken(token);

    // console.log(decodedUser);

    // Check if the user exists in database
    const user = await pool.query(`SELECT * FROM users WHERE id=$1`, [
      decodedUser.userId,
    ]);

    if (user.rowCount === 0) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });

      return;
    }

    req.user = decodedUser;

    next();
  } catch {
    res.status(401).json({
      message: "Invalid or expired token!",
    });
  }
};
