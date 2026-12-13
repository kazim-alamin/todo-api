import { pool } from "../../db.js";

export const insertUser = async (
  name: string,
  email: string,
  passwordHash: string,
  role?: string,
) => {
  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, COALESCE($4, 'user'))
       RETURNING id, name, email, role, created_at`,
    [name, email, passwordHash, role],
  );

  return result.rows[0];
};

export const getAllUsers = async () => {
  const result = await pool.query(
    `SELECT id, name, email, role, is_active, created_at
           FROM users
           ORDER BY created_at DESC`,
  );

  return result.rows;
};

export const getUserById = async (id: string) => {
  const result = await pool.query(
    `SELECT id, name, email, role, is_active, created_at FROM USERS WHERE ID = $1`,
    [id],
  );

  return result.rows[0] ?? null;
};

export const updateUser = async (
  id: string,
  name: string,
  email: string,
  role?: string,
) => {
  const result = await pool.query(
    `UPDATE users SET name = $1, email = $2, role = COALESCE($3, role)
        WHERE id = $4
        RETURNING id, name, email, role, created_at`,
    [name, email, role, id],
  );

  return result.rows[0];
};

export const deleteUser = async (id: string) => {
  const result = await pool.query(
    `DELETE FROM users WHERE id = $1 RETURNING id`,
    [id],
  );
  return result.rows[0] ?? null;
};
