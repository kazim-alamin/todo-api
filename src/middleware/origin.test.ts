import assert from "node:assert/strict";
import { test } from "node:test";
import type { Request, Response } from "express";

process.env.FRONTEND_ORIGINS = "https://app.example.com";

const { requireAllowedOrigin } = await import("./origin.js");

const runOriginCheck = (origin: string | undefined) => {
  let statusCode: number | undefined;
  let responseBody: unknown;
  let nextCalled = false;
  const req = {
    get: (header: string) => (header === "origin" ? origin : undefined),
  } as unknown as Request;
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

  requireAllowedOrigin(req, res, () => {
    nextCalled = true;
  });

  return { nextCalled, responseBody, statusCode };
};

test("configured browser origins are allowed", () => {
  const result = runOriginCheck("https://app.example.com");

  assert.equal(result.nextCalled, true);
  assert.equal(result.statusCode, undefined);
});

test("unconfigured browser origins are rejected", () => {
  const result = runOriginCheck("https://untrusted.example");

  assert.equal(result.nextCalled, false);
  assert.equal(result.statusCode, 403);
});

test("requests without an origin remain usable by API clients", () => {
  const result = runOriginCheck(undefined);

  assert.equal(result.nextCalled, true);
  assert.equal(result.statusCode, undefined);
});
