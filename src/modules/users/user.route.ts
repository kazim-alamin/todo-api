import { Router } from "express";
import { auth } from "../../middleware/auth.js";
import {
  createUser,
  editUser,
  getUser,
  getUsers,
  removeUser,
} from "./user.controller.js";

const router = Router();

router.post("/", auth, createUser);
router.get("/", auth, getUsers);
router.get("/:id", auth, getUser);
router.put("/:id", auth, editUser);
router.delete("/:id", auth, removeUser);

export default router;
