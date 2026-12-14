import assert from "node:assert/strict";
import { test } from "node:test";

process.env.DATABASE_URL = "postgres://test:test@127.0.0.1:5432/test";

const { pool } = await import("../../db.js");
const {
  deleteTaskForUser,
  getTaskByIdForUser,
  getTasksByUserId,
  updateTaskForUser,
} = await import("./task.service.js");

test("task reads and mutations are scoped to the authenticated user", async () => {
  const calls: Array<{ params: unknown[]; sql: string }> = [];
  const previousQuery = Object.getOwnPropertyDescriptor(pool, "query");

  Object.defineProperty(pool, "query", {
    configurable: true,
    value: async (sql: string, params: unknown[] = []) => {
      calls.push({ params, sql: sql.replace(/\s+/g, " ").trim() });
      return { rows: [{}], rowCount: 1 };
    },
  });

  try {
    await getTasksByUserId("owner-1");
    await getTaskByIdForUser("task-1", "owner-1");
    await updateTaskForUser("task-1", "owner-1", "Updated", null, true);
    const deleted = await deleteTaskForUser("task-1", "owner-1");

    const [listCall, ...scopedCalls] = calls;
    assert.ok(listCall);
    assert.match(listCall.sql, /WHERE user_id = \$1/);
    assert.deepEqual(listCall.params, ["owner-1"]);

    for (const call of scopedCalls) {
      assert.match(call.sql, /WHERE id = \$1 AND user_id = \$2/);
      assert.deepEqual(call.params.slice(0, 2), ["task-1", "owner-1"]);
    }

    assert.equal(deleted, true);
  } finally {
    if (previousQuery) {
      Object.defineProperty(pool, "query", previousQuery);
    } else {
      Reflect.deleteProperty(pool, "query");
    }
  }
});
