import type { NextFunction, Request, Response } from "express";
import { appendFile } from "node:fs/promises";

export const logger = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const log = `${new Date().toISOString()} | ${req.method} | ${req.originalUrl}\n`;

  try {
    await appendFile("logger.txt", log);
  } catch (error) {
    console.error("Logger failed:", error);
  }

  next();
};
