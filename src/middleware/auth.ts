import type { NextFunction, Request, Response } from "express";
import { verifyAccessToken } from "../utils/token.js";

export const auth = (req: Request, res: Response, next: NextFunction) => {
  try {
    console.log(req.headers);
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

    const user = verifyAccessToken(token);

    // console.log("Request User:", req.user);
    // console.log("Authenticated user:", user);

    req.user = user;

    next();
  } catch {
    res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};
