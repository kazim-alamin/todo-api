import { Router } from "express";
import { auth } from "../../middleware/auth.js";
import { login, logout, logoutAll, refresh } from "./auth.controller.js";

const router = Router();

router.post("/login", login);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.post("/logout-all", auth, logoutAll);

export default router;