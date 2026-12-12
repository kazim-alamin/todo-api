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
router.get("/", getUsers);
router.get("/:id", getUser);
router.put("/:id", editUser);
router.delete("/:id", removeUser);

export default router;
