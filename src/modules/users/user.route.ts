import { Router } from "express";
import {
  createUser,
  editUser,
  getUser,
  getUsers,
  removeUser,
} from "./user.controller.js";

const router = Router();

router.post("/", createUser);
router.get("/", getUsers);
router.get("/:id", getUser);
router.put("/:id", editUser);
router.delete("/:id", removeUser);

export default router;
