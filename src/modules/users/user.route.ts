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

router.post("/", createUser);
router.get("/", auth, getUsers);
router.get("/:id", auth, getUser);
router.put("/:id", editUser);
router.delete("/:id", removeUser);

export default router;
