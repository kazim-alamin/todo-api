import assert from "node:assert/strict";
import { test } from "node:test";

process.env.DATABASE_URL = "postgres://test:test@127.0.0.1:5432/test";

const { pool } = await import("../../db.js");
const {
  registerUserAndStoreRefreshToken,
  revokeRefreshTokenFamilyByHash,
  rotateRefreshToken,
} = await import("./auth.service.js");

const activeUser = {
  id: "user-1",
  name: "Test User",
  email: "test@example.com",
  role: "admin",
  is_active: true,
};

const installFakeClient = (options?: {
  inactiveUser?: boolean;
  revokedAt?: Date | null;
  failOnInsert?: boolean;
}) => {
  const calls: string[] = [];
  let released = false;
  const client = {
    query: async (sql: string) => {
      const normalizedSql = sql.replace(/\s+/g, " ").trim();
      calls.push(normalizedSql);

      if (normalizedSql === "BEGIN" || normalizedSql === "COMMIT") {
        return { rows: [], rowCount: 0 };
      }

      if (normalizedSql === "ROLLBACK") {
        return { rows: [], rowCount: 0 };
      }

      if (normalizedSql.startsWith("SELECT id, name, email, role, is_active")) {
        return {
          rows: [
            {
              ...activeUser,
              is_active: options?.inactiveUser ? false : true,
            },
          ],
          rowCount: 1,
        };
      }

      if (normalizedSql.startsWith("INSERT INTO users")) {
        return {
          rows: [
            {
              id: "new-user",
              name: "New User",
              email: "new@example.com",
              role: "user",
            },
          ],
          rowCount: 1,
        };
      }

      if (normalizedSql.startsWith("SELECT id FROM users")) {
        return { rows: [{ id: "user-1" }], rowCount: 1 };
      }

      if (normalizedSql.startsWith("SELECT family_id, user_id")) {
        return {
          rows: [{ family_id: "family-1", user_id: "user-1" }],
          rowCount: 1,
        };
      }

      if (normalizedSql.startsWith("SELECT id, user_id, family_id")) {
        return {
          rows: [
            {
              id: "old-token",
              user_id: "user-1",
              family_id: "family-1",
              expires_at: new Date(Date.now() + 60_000),
              revoked_at: options?.revokedAt ?? null,
            },
          ],
          rowCount: 1,
        };
      }

      if (normalizedSql.startsWith("UPDATE refresh_tokens")) {
        return { rows: [{ id: "old-token" }], rowCount: 1 };
      }

      if (normalizedSql.startsWith("INSERT INTO refresh_tokens")) {
        if (options?.failOnInsert) {
          throw new Error("refresh token insert failed");
        }

        return { rows: [], rowCount: 1 };
      }

      throw new Error(`Unexpected SQL in test: ${normalizedSql}`);
    },
    release: () => {
      released = true;
    },
  };

  const previousConnect = Object.getOwnPropertyDescriptor(pool, "connect");
  Object.defineProperty(pool, "connect", {
    configurable: true,
    value: async () => client,
  });

  return {
    calls,
    wasReleased: () => released,
    restore: () => {
      if (previousConnect) {
        Object.defineProperty(pool, "connect", previousConnect);
      } else {
        Reflect.deleteProperty(pool, "connect");
      }
    },
  };
};

test("signup stores a regular account and refresh token in one transaction", async () => {
  const fake = installFakeClient();

  try {
    const user = await registerUserAndStoreRefreshToken(
      "new-user",
      "New User",
      "new@example.com",
      "password-hash",
      "refresh-hash",
      new Date(Date.now() + 60_000),
    );

    assert.deepEqual(user, {
      id: "new-user",
      name: "New User",
      email: "new@example.com",
      role: "user",
    });

    const userInsertIndex = fake.calls.findIndex((sql) =>
      sql.startsWith("INSERT INTO users"),
    );
    const refreshInsertIndex = fake.calls.findIndex((sql) =>
      sql.startsWith("INSERT INTO refresh_tokens"),
    );
    const commitIndex = fake.calls.indexOf("COMMIT");

    assert.match(fake.calls[userInsertIndex] ?? "", /'user'/);
    assert.ok(userInsertIndex < refreshInsertIndex);
    assert.ok(refreshInsertIndex < commitIndex);
    assert.equal(fake.wasReleased(), true);
  } finally {
    fake.restore();
  }
});

test("signup rolls back account creation when refresh token storage fails", async () => {
  const fake = installFakeClient({ failOnInsert: true });

  try {
    await assert.rejects(
      registerUserAndStoreRefreshToken(
        "new-user",
        "New User",
        "new@example.com",
        "password-hash",
        "refresh-hash",
        new Date(Date.now() + 60_000),
      ),
      /refresh token insert failed/,
    );

    assert.ok(fake.calls.includes("ROLLBACK"));
    assert.equal(fake.calls.includes("COMMIT"), false);
    assert.equal(fake.wasReleased(), true);
  } finally {
    fake.restore();
  }
});

test("rotation consumes the old token and inserts its replacement before commit", async () => {
  const fake = installFakeClient();

  try {
    const user = await rotateRefreshToken(
      "user-1",
      "old-hash",
      "new-hash",
      new Date(Date.now() + 60_000),
    );

    assert.deepEqual(user, {
      id: "user-1",
      name: "Test User",
      email: "test@example.com",
      role: "admin",
    });
    const revokeIndex = fake.calls.findIndex((sql) =>
      sql.includes("WHERE id = $1"),
    );
    const insertIndex = fake.calls.findIndex((sql) =>
      sql.startsWith("INSERT INTO refresh_tokens"),
    );
    const commitIndex = fake.calls.indexOf("COMMIT");

    assert.ok(fake.calls.some((sql) => sql.endsWith("FOR UPDATE")));
    const userLockIndex = fake.calls.findIndex((sql) =>
      sql.startsWith("SELECT id, name, email, role, is_active"),
    );
    const tokenLockIndex = fake.calls.findIndex((sql) =>
      sql.startsWith("SELECT id, user_id, family_id"),
    );
    assert.ok(userLockIndex < tokenLockIndex);
    assert.ok(revokeIndex < insertIndex);
    assert.ok(insertIndex < commitIndex);
    assert.equal(fake.wasReleased(), true);
  } finally {
    fake.restore();
  }
});

test("replay revokes the token family and does not issue a replacement", async () => {
  const fake = installFakeClient({ revokedAt: new Date() });

  try {
    const result = await rotateRefreshToken(
      "user-1",
      "replayed-hash",
      "unused-hash",
      new Date(Date.now() + 60_000),
    );

    assert.equal(result, null);
    assert.ok(fake.calls.some((sql) => sql.includes("WHERE family_id = $1")));
    assert.equal(
      fake.calls.some((sql) => sql.startsWith("INSERT INTO refresh_tokens")),
      false,
    );
    assert.ok(fake.calls.includes("COMMIT"));
    assert.equal(fake.wasReleased(), true);
  } finally {
    fake.restore();
  }
});

test("inactive accounts cannot rotate refresh tokens", async () => {
  const fake = installFakeClient({ inactiveUser: true });

  try {
    const result = await rotateRefreshToken(
      "user-1",
      "old-hash",
      "new-hash",
      new Date(Date.now() + 60_000),
    );

    assert.equal(result, null);
    assert.ok(fake.calls.some((sql) => sql.includes("WHERE user_id = $1")));
    assert.equal(
      fake.calls.some((sql) => sql.startsWith("INSERT INTO refresh_tokens")),
      false,
    );
  } finally {
    fake.restore();
  }
});

test("replacement insertion failure rolls back the transaction", async () => {
  const fake = installFakeClient({ failOnInsert: true });

  try {
    await assert.rejects(
      rotateRefreshToken(
        "user-1",
        "old-hash",
        "new-hash",
        new Date(Date.now() + 60_000),
      ),
      /refresh token insert failed/,
    );

    assert.ok(fake.calls.includes("ROLLBACK"));
    assert.equal(fake.calls.includes("COMMIT"), false);
    assert.equal(fake.wasReleased(), true);
  } finally {
    fake.restore();
  }
});

test("logout revokes the whole family for a matching token hash", async () => {
  const previousQuery = Object.getOwnPropertyDescriptor(pool, "query");
  Object.defineProperty(pool, "query", {
    configurable: true,
    value: async (sql: string) => {
      assert.match(sql, /SELECT user_id/);
      return { rows: [{ user_id: "user-1" }], rowCount: 1 };
    },
  });
  const fake = installFakeClient();

  try {
    assert.equal(await revokeRefreshTokenFamilyByHash("token-hash"), true);
    assert.ok(fake.calls.some((sql) => sql.includes("WHERE family_id = $1")));
    assert.ok(fake.calls.includes("COMMIT"));
  } finally {
    fake.restore();

    if (previousQuery) {
      Object.defineProperty(pool, "query", previousQuery);
    } else {
      Reflect.deleteProperty(pool, "query");
    }
  }
});
