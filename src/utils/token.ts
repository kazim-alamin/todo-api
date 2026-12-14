import { randomUUID } from "node:crypto";
import "dotenv/config";
import jwt, { type JwtPayload } from "jsonwebtoken";

const accessSecret = process.env.JWT_ACCESS_SECRET;
const refreshSecret = process.env.JWT_REFRESH_SECRET;

if (!accessSecret || !refreshSecret) {
  throw new Error("JWT secrets are missing");
}

if (accessSecret === refreshSecret) {
  throw new Error("JWT access and refresh secrets must be different");
}

// Validate expiration configuration
const parseExpiresIn = (
  name: string,
  value: string | undefined,
  defaultValue: string,
): number => {
  const expiresIn = value?.trim() || defaultValue;
  const match = /^([1-9]\d*)(s|m|h|d)$/i.exec(expiresIn);

  if (!match?.[1] || !match[2]) {
    throw new Error(`${name} has an invalid expiration value`);
  }

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();

  const multiplier =
    unit === "s" ? 1 : unit === "m" ? 60 : unit === "h" ? 3600 : 86400;

  const seconds = amount * multiplier;

  if (!Number.isSafeInteger(seconds)) {
    throw new Error(`${name} is outside the supported range`);
  }

  return seconds;
};

const accessExpiresIn = parseExpiresIn(
  "JWT_ACCESS_EXPIRES_IN",
  process.env.JWT_ACCESS_EXPIRES_IN,
  "15m",
);

const refreshExpiresIn = parseExpiresIn(
  "JWT_REFRESH_EXPIRES_IN",
  process.env.JWT_REFRESH_EXPIRES_IN,
  "7d",
);

// Token payload types
export interface AccessTokenPayload extends JwtPayload {
  userId: string;
  role: string;
  tokenUse: "access";
}

export interface RefreshTokenPayload extends JwtPayload {
  userId: string;
  tokenUse: "refresh";
}

// Generate Access Token
export const generateAccessToken = (payload: {
  userId: string;
  role: string;
}) => {
  return jwt.sign({ ...payload, tokenUse: "access" }, accessSecret, {
    expiresIn: accessExpiresIn,
  });
};

// Verify Access Token
export const verifyAccessToken = (token: string): AccessTokenPayload => {
  const decoded = jwt.verify(token, accessSecret);

  if (
    typeof decoded === "string" ||
    typeof decoded.userId !== "string" ||
    typeof decoded.role !== "string" ||
    decoded.tokenUse !== "access"
  ) {
    throw new Error("Invalid access token");
  }

  return decoded as AccessTokenPayload;
};

// Generate Refresh Token
export const generateRefreshToken = (payload: { userId: string }) => {
  return jwt.sign(
    { ...payload, tokenUse: "refresh", jti: randomUUID() },
    refreshSecret,
    {
      expiresIn: refreshExpiresIn,
    },
  );
};

// Verify Refresh Token
export const verifyRefreshToken = (token: string): RefreshTokenPayload => {
  const decoded = jwt.verify(token, refreshSecret);

  if (
    typeof decoded === "string" ||
    typeof decoded.userId !== "string" ||
    decoded.tokenUse !== "refresh"
  ) {
    throw new Error("Invalid refresh token");
  }

  return decoded as RefreshTokenPayload;
};
