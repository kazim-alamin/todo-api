import { Router } from "express";
import { createNewProfile, getUserProfile } from "./profile.controller.js";

const router = Router();

router.post("/", createNewProfile);
router.get("/:userId", getUserProfile);

export default router;
