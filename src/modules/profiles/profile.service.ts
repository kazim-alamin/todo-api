import { pool } from "../../db.js";

export const createProfile = async (
  userId: string,
  bio: string,
  phone: string,
  address: string,
) => {
  const result = await pool.query(
    `INSERT INTO profiles (user_id, bio, phone, address)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [userId, bio, phone, address],
  );

  return result.rows[0];
};

export const getProfileByUserId = async (userId: string) => {
  const result = await pool.query(`SELECT * FROM profiles WHERE user_id = $1`, [
    userId,
  ]);

  return result.rows[0] ?? null;
};
