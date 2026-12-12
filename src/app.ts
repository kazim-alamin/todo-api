import express from "express";
import { logger } from "./middleware/logger.js";
import profileRoutes from "./modules/profiles/profile.route.js";
import userRoutes from "./modules/users/user.route.js";

const app = express();

app.use(express.json());

app.use(logger);

app.get("/", (req, res) => {
  res.send("Welcome to To-Do API!");
});

app.use("/users", userRoutes);
app.use("/profiles", profileRoutes);

export default app;
