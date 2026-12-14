import express from "express";
import cookieParser from "cookie-parser";
import { globalErrorHandler } from "./middleware/globalErrorHandler.js";
import { logger } from "./middleware/logger.js";
import authRoutes from "./modules/auth/auth.route.js";
import profileRoutes from "./modules/profiles/profile.route.js";
import userRoutes from "./modules/users/user.route.js";

const app = express();

app.use(express.json());
app.use(cookieParser());

app.use(logger);

app.get("/", (req, res) => {
  res.send("Welcome to To-Do API!");
});

app.use("/auth", authRoutes);
app.use("/users", userRoutes);
app.use("/profiles", profileRoutes);

app.use(globalErrorHandler);

export default app;
