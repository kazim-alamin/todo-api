import express from "express";
import { pool } from "./db.js";
import userRoutes from "./modules/users/user.route.js";

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.send("Welcome to To-Do API!");
});

app.use("/users", userRoutes);

export default app;
