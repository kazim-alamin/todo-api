import "dotenv/config";
import jwt, { type JwtPayload } from "jsonwebtoken";

const secret = process.env.JWT_ACCESS_SECRET;

if (!secret) {
  throw new Error("JWT_ACCESS_SECRET is missing");
}

export interface AccessTokenPayload extends JwtPayload {
  userId: string;
  // role: string;
}

export const generateAccessToken = (payload: AccessTokenPayload) => {
  return jwt.sign(
    {
      userId: payload.userId,
      // role: payload.role,
    },
    secret,
    {
      expiresIn: "15m",
    },
  );
};

export const verifyAccessToken = (token: string): AccessTokenPayload => {
  const decoded = jwt.verify(token, secret);

  if (
    typeof decoded === "string" ||
    typeof decoded.userId !== "string"
    // || typeof decoded.role !== "string"
  ) {
    throw new Error("Invalid token payload");
  }

  return decoded as AccessTokenPayload;
};
