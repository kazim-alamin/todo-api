import assert from "node:assert/strict";
import { test } from "node:test";
import type { Request, Response } from "express";
import { authorizeUserOrAdmin } from "./authorize.js";

const makeRequest = (
  user: Request["user"],
  targetUserId: unknown,
): Request =>
  ({
    user,
    body: { targetUserId },
    params: {},
  }) as unknown as Request;

const runAuthorization = (user: Request["user"], targetUserId: unknown) => {
  let statusCode: number | undefined;
  let responseBody: unknown;
  let nextCalled = false;
  const res = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(body: unknown) {
      responseBody = body;
      return this;
    },
  } as unknown as Response;

  authorizeUserOrAdmin((req) => req.body.targetUserId)(
    makeRequest(user, targetUserId),
    res,
    () => {
      nextCalled = true;
    },
  );

  return { nextCalled, responseBody, statusCode };
};

test("owner can access their own user resource", () => {
  const result = runAuthorization(
    { userId: "user-1", role: "user", tokenUse: "access" },
    "user-1",
  );

  assert.equal(result.nextCalled, true);
  assert.equal(result.statusCode, undefined);
});

test("a user cannot access another user's resource", () => {
  const result = runAuthorization(
    { userId: "user-1", role: "user", tokenUse: "access" },
    "user-2",
  );

  assert.equal(result.nextCalled, false);
  assert.equal(result.statusCode, 403);
});

test("admin can access another user's resource", () => {
  const result = runAuthorization(
    { userId: "admin-1", role: "admin", tokenUse: "access" },
    "user-2",
  );

  assert.equal(result.nextCalled, true);
  assert.equal(result.statusCode, undefined);
});

test("unauthenticated requests are rejected", () => {
  const result = runAuthorization(undefined, "user-1");

  assert.equal(result.nextCalled, false);
  assert.equal(result.statusCode, 401);
});
