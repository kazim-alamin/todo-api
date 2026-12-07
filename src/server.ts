import express from "express";
import { readFile } from "node:fs/promises";
import { pool } from "./db.js";

const app = express();

const PORT = 5000;

app.use(express.json());

async function startServer() {
  try {
    const schema = await readFile(
      new URL("./schema.sql", import.meta.url),
      "utf-8",
    );

    await pool.query(schema);

    console.log("Database tables created successfully!");

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    await pool.end();
    process.exit(1);
  }
}

startServer();
