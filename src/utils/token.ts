import jwt from "jsonwebtoken";

const secret = process.env.JWT_ACCESS_SECRET;

if (!secret) {
  throw new Error("JWT_ACCESS_SECRET is missing");
}

export const generateAccessToken = (payload: {
  userId: string;
  role: string;
}) => {
  return jwt.sign(payload, secret, {
    expiresIn: "15m",
  });
};

export const verifyAccessToken = (token: string) => {
  return jwt.verify(token, secret);
};
