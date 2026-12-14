import type { Request, Response } from "express";
import { comparePassword } from "../../utils/password.js";
import { hashRefreshToken } from "../../utils/refreshToken.js";
import {
  generateAccessToken,
  generateRefreshToken,
  type RefreshTokenPayload,
  verifyRefreshToken,
} from "../../utils/token.js";
import {
  findUserByEmail,
  revokeAllRefreshTokens,
  revokeRefreshTokenFamilyByHash,
  rotateRefreshToken,
  storeRefreshToken,
} from "./auth.service.js";

const refreshCookieName = "refreshToken";
const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/auth",
};

const getRefreshTokenExpiresAt = (token: string) => {
  const decoded = verifyRefreshToken(token);

  if (typeof decoded.exp !== "number") {
    throw new Error("Refresh token expiration is missing");
  }

  return new Date(decoded.exp * 1000);
};

const setRefreshCookie = (res: Response, token: string) => {
  res.cookie(refreshCookieName, token, {
    ...refreshCookieOptions,
    expires: getRefreshTokenExpiresAt(token),
  });
};

const clearRefreshCookie = (res: Response) => {
  res.clearCookie(refreshCookieName, refreshCookieOptions);
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({
        message: "Email and password are required",
      });
      return;
    }

    const user = await findUserByEmail(email);

    if (!user || user.is_active !== true) {
      res.status(401).json({
        message: "Invalid email or password",
      });
      return;
    }

    const isPasswordValid = await comparePassword(password, user.password_hash);

    if (!isPasswordValid) {
      res.status(401).json({
        message: "Invalid email or password",
      });
      return;
    }

    const accessToken = generateAccessToken({
      userId: user.id,
      role: user.role,
    });

    const refreshToken = generateRefreshToken({
      userId: user.id,
    });

    const tokenHash = hashRefreshToken(refreshToken);
    await storeRefreshToken(
      user.id,
      tokenHash,
      getRefreshTokenExpiresAt(refreshToken),
    );
    setRefreshCookie(res, refreshToken);

    res.status(200).json({
      success: true,
      message: "Login successful",
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Login failed",
    });
  }
};

export const refresh = async (req: Request, res: Response) => {
  const token: unknown = req.cookies?.[refreshCookieName];

  if (typeof token !== "string" || token.length === 0) {
    clearRefreshCookie(res);
    res.status(401).json({ message: "Refresh token required" });
    return;
  }

  let decoded: RefreshTokenPayload;

  try {
    decoded = verifyRefreshToken(token);
  } catch {
    clearRefreshCookie(res);
    res.status(401).json({ message: "Invalid or expired refresh token" });
    return;
  }

  const newRefreshToken = generateRefreshToken({
    userId: decoded.userId,
  });
  const rotatedUser = await rotateRefreshToken(
    decoded.userId,
    hashRefreshToken(token),
    hashRefreshToken(newRefreshToken),
    getRefreshTokenExpiresAt(newRefreshToken),
  );

  if (!rotatedUser) {
    clearRefreshCookie(res);
    res.status(401).json({ message: "Invalid or expired refresh token" });
    return;
  }

  const accessToken = generateAccessToken({
    userId: rotatedUser.id,
    role: rotatedUser.role,
  });

  setRefreshCookie(res, newRefreshToken);
  res.status(200).json({
    success: true,
    accessToken,
  });
};

export const logout = async (req: Request, res: Response) => {
  const token: unknown = req.cookies?.[refreshCookieName];
  clearRefreshCookie(res);

  if (typeof token === "string" && token.length > 0) {
    await revokeRefreshTokenFamilyByHash(hashRefreshToken(token));
  }

  res.status(204).end();
};

export const logoutAll = async (req: Request, res: Response) => {
  const userId = req.user?.userId;

  if (!userId) {
    res.status(401).json({ message: "Authentication required" });
    return;
  }

  clearRefreshCookie(res);
  await revokeAllRefreshTokens(userId);
  res.status(204).end();
};
