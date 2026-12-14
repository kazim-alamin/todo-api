import type { PoolClient } from "pg";
import { pool } from "../../db.js";

export const findUserByEmail = async (email: string) => {
  const result = await pool.query(
    `SELECT id, name, email, role, password_hash, is_active
     FROM users
     WHERE email = $1`,
    [email],
  );

  return result.rows[0] ?? null;
};

export const storeRefreshToken = async (
  userId: string,
  tokenHash: string,
  expiresAt: Date,
) => {
  const result = await pool.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)
     RETURNING id, user_id, expires_at`,
    [userId, tokenHash, expiresAt],
  );

  return result.rows[0];
};

interface RefreshTokenRow {
  id: string;
  user_id: string;
  family_id: string;
  expires_at: Date;
  revoked_at: Date | null;
}

interface ActiveUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
}

interface RegisteredUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
}

const withTransaction = async <T>(
  run: (client: PoolClient) => Promise<T>,
): Promise<T> => {
  const client = await pool.connect();
  let transactionOpen = false;

  try {
    await client.query("BEGIN");
    transactionOpen = true;

    const result = await run(client);

    await client.query("COMMIT");
    transactionOpen = false;
    return result;
  } catch (error) {
    if (transactionOpen) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Failed to roll back auth transaction:", rollbackError);
      }
    }

    throw error;
  } finally {
    client.release();
  }
};

export const registerUserAndStoreRefreshToken = async (
  userId: string,
  name: string,
  email: string,
  passwordHash: string,
  refreshTokenHash: string,
  refreshTokenExpiresAt: Date,
) => {
  return withTransaction(async (client) => {
    const userResult = await client.query<RegisteredUserRow>(
      `INSERT INTO users (id, name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, 'user')
       RETURNING id, name, email, role`,
      [userId, name, email, passwordHash],
    );
    const user = userResult.rows[0];

    if (!user) {
      throw new Error("User registration did not return a user");
    }

    await client.query(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [user.id, refreshTokenHash, refreshTokenExpiresAt],
    );

    return user;
  });
};

export const rotateRefreshToken = async (
  userId: string,
  oldTokenHash: string,
  newTokenHash: string,
  newExpiresAt: Date,
) => {
  return withTransaction(async (client) => {
    const userResult = await client.query<ActiveUserRow>(
      `SELECT id, name, email, role, is_active
       FROM users
       WHERE id = $1
       FOR UPDATE`,
      [userId],
    );
    const user = userResult.rows[0];

    if (!user || user.is_active !== true) {
      await client.query(
        `UPDATE refresh_tokens
         SET revoked_at = NOW()
         WHERE user_id = $1
           AND revoked_at IS NULL`,
        [userId],
      );
      return null;
    }

    const storedToken = await client.query<RefreshTokenRow>(
      `SELECT id, user_id, family_id, expires_at, revoked_at
       FROM refresh_tokens
       WHERE token_hash = $1
       FOR UPDATE`,
      [oldTokenHash],
    );
    const oldToken = storedToken.rows[0];

    if (!oldToken || oldToken.user_id !== user.id) {
      return null;
    }

    if (oldToken.revoked_at) {
      await client.query(
        `UPDATE refresh_tokens
         SET revoked_at = NOW()
         WHERE family_id = $1
           AND revoked_at IS NULL`,
        [oldToken.family_id],
      );
      return null;
    }

    if (oldToken.expires_at.getTime() <= Date.now()) {
      await client.query(
        `UPDATE refresh_tokens
           SET revoked_at = NOW()
           WHERE id = $1
             AND revoked_at IS NULL`,
        [oldToken.id],
      );
      return null;
    }

    const revokedToken = await client.query(
      `UPDATE refresh_tokens
       SET revoked_at = NOW()
       WHERE id = $1
         AND revoked_at IS NULL
       RETURNING id`,
      [oldToken.id],
    );

    if (revokedToken.rowCount !== 1) {
      throw new Error("Refresh token could not be consumed");
    }

    await client.query(
      `INSERT INTO refresh_tokens (user_id, family_id, token_hash, expires_at)
       VALUES ($1, $2, $3, $4)`,
      [user.id, oldToken.family_id, newTokenHash, newExpiresAt],
    );

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
  });
};

export const revokeRefreshTokenFamilyByHash = async (tokenHash: string) => {
  const storedToken = await pool.query<{ user_id: string }>(
    `SELECT user_id
     FROM refresh_tokens
     WHERE token_hash = $1`,
    [tokenHash],
  );

  const userId = storedToken.rows[0]?.user_id;

  if (!userId) {
    return false;
  }

  return withTransaction(async (client) => {
    const user = await client.query<{ id: string }>(
      `SELECT id
       FROM users
       WHERE id = $1
       FOR UPDATE`,
      [userId],
    );

    if (user.rowCount !== 1) {
      return false;
    }

    const token = await client.query<{ family_id: string; user_id: string }>(
      `SELECT family_id, user_id
       FROM refresh_tokens
       WHERE token_hash = $1
       FOR UPDATE`,
      [tokenHash],
    );
    const row = token.rows[0];

    if (!row || row.user_id !== userId) {
      return false;
    }

    const revoked = await client.query(
      `UPDATE refresh_tokens
       SET revoked_at = NOW()
       WHERE family_id = $1
         AND revoked_at IS NULL
       RETURNING id`,
      [row.family_id],
    );

    return (revoked.rowCount ?? 0) > 0;
  });
};

export const revokeAllRefreshTokens = async (userId: string) => {
  return withTransaction(async (client) => {
    const user = await client.query<{ id: string }>(
      `SELECT id
       FROM users
       WHERE id = $1
       FOR UPDATE`,
      [userId],
    );

    if (user.rowCount !== 1) {
      return 0;
    }

    const revoked = await client.query(
      `UPDATE refresh_tokens
       SET revoked_at = NOW()
       WHERE user_id = $1
         AND revoked_at IS NULL
       RETURNING id`,
      [userId],
    );

    return revoked.rowCount ?? 0;
  });
};
