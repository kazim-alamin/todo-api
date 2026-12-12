import type { Request } from "express";
import { pool } from "../../db.js";

export const insertUser = async (name: string, email: string, passwordHash: string) => {
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name, email, passwordHash],
    );

    return result.rows[0];
}

export const getAllUsers = async () => {
  const result = await pool.query(
    `SELECT id, name, email, created_at
           FROM users
           ORDER BY created_at DESC`,
  );

  return result.rows;
};

export const getUserById = async (id: string) => {
  const result = await pool.query(
    `SELECT id, name, email, created_at FROM USERS WHERE ID = $1`,
    [id],
  );

  return result.rows[0] ?? null;
};

export const updateUser = async (id: string, name: string, email: string) => {
  const result = await pool.query(
    `UPDATE users SET name = $1, email = $2
        WHERE id = $3
        RETURNING id, name, email, created_at`,
    [name, email, id],
  );
};

export const deleteUser = async (id: string) => {
  const result = await pool.query(
    `DELETE FROM users WHERE id = $1 RETURNING id`,
    [id],
  );
  return result.rows[0] ?? null;
};
