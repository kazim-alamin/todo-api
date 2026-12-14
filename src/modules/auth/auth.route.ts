import { Router } from "express";
import { auth } from "../../middleware/auth.js";
import { requireAllowedOrigin } from "../../middleware/origin.js";
import {
  login,
  logout,
  logoutAll,
  refresh,
  register,
} from "./auth.controller.js";

const router = Router();

router.post("/register", requireAllowedOrigin, register);
router.post("/login", requireAllowedOrigin, login);
router.post("/refresh", requireAllowedOrigin, refresh);
router.post("/logout", requireAllowedOrigin, logout);
router.post("/logout-all", requireAllowedOrigin, auth, logoutAll);

export default router;