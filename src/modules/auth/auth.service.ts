import { pool } from "../../db.js";

export const findUserByEmail = async (email: string) => {
  const result = await pool.query(
    `SELECT id, name, email, role, password_hash
     FROM users
     WHERE email = $1`,
    [email],
  );

  return result.rows[0] ?? null;
};
