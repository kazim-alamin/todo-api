import assert from "node:assert/strict";
import { test } from "node:test";

process.env.JWT_ACCESS_SECRET = "test-access-secret";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret";
process.env.JWT_ACCESS_EXPIRES_IN = "15m";
process.env.JWT_REFRESH_EXPIRES_IN = "7d";

const {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} = await import("./token.js");

test("access and refresh tokens only verify for their intended purpose", () => {
  const accessToken = generateAccessToken({
    userId: "user-1",
    role: "admin",
  });

  const refreshToken = generateRefreshToken({
    userId: "user-1",
  });

  assert.equal(verifyAccessToken(accessToken).tokenUse, "access");
  assert.equal(verifyRefreshToken(refreshToken).tokenUse, "refresh");
  assert.throws(() => verifyAccessToken(refreshToken));
  assert.throws(() => verifyRefreshToken(accessToken));
});

test("refresh token generation produces unique values for immediate rotation", () => {
  const first = generateRefreshToken({ userId: "user-1" });
  const second = generateRefreshToken({ userId: "user-1" });

  assert.notEqual(first, second);
  assert.equal(verifyRefreshToken(first).userId, "user-1");
  assert.equal(verifyRefreshToken(second).userId, "user-1");
});
