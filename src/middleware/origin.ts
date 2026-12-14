import "dotenv/config";
import type { CorsOptions } from "cors";
import type { NextFunction, Request, Response } from "express";

export const frontendOrigins = (process.env.FRONTEND_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedOrigins = new Set(frontendOrigins);

export const corsOptions: CorsOptions = {
  origin: frontendOrigins.length > 0 ? frontendOrigins : false,
  credentials: true,
};

export const requireAllowedOrigin = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const origin = req.get("origin");

  if (!origin || allowedOrigins.has(origin)) {
    next();
    return;
  }

  res.status(403).json({ message: "Origin is not allowed" });
};
