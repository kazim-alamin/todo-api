import { pool } from "../../db.js";

export const createTask = async (
  userId: string,
  title: string,
  description: string | null,
) => {
  const result = await pool.query(
    `INSERT INTO tasks (user_id, title, description)
     VALUES ($1, $2, $3)
     RETURNING id, user_id, title, description, is_completed, created_at, updated_at`,
    [userId, title, description],
  );

  return result.rows[0];
};

export const getTasksByUserId = async (userId: string) => {
  const result = await pool.query(
    `SELECT id, user_id, title, description, is_completed, created_at, updated_at
     FROM tasks
     WHERE user_id = $1
     ORDER BY created_at DESC`,
    [userId],
  );

  return result.rows;
};

export const getTaskByIdForUser = async (taskId: string, userId: string) => {
  const result = await pool.query(
    `SELECT id, user_id, title, description, is_completed, created_at, updated_at
     FROM tasks
     WHERE id = $1 AND user_id = $2`,
    [taskId, userId],
  );

  return result.rows[0] ?? null;
};

export const updateTaskForUser = async (
  taskId: string,
  userId: string,
  title: string,
  description: string | null,
  isCompleted: boolean,
) => {
  const result = await pool.query(
    `UPDATE tasks
     SET title = $3, description = $4, is_completed = $5, updated_at = NOW()
     WHERE id = $1 AND user_id = $2
     RETURNING id, user_id, title, description, is_completed, created_at, updated_at`,
    [taskId, userId, title, description, isCompleted],
  );

  return result.rows[0] ?? null;
};

export const deleteTaskForUser = async (taskId: string, userId: string) => {
  const result = await pool.query(
    `DELETE FROM tasks WHERE id = $1 AND user_id = $2 RETURNING id`,
    [taskId, userId],
  );

  return result.rowCount === 1;
};
