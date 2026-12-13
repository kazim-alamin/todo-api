import { Router } from "express";
import { auth } from "../../middleware/auth.js";
import { authorize } from "../../middleware/authorize.js";
import {
  createUser,
  editUser,
  getUser,
  getUsers,
  removeUser,
} from "./user.controller.js";

const router = Router();

router.post("/", auth, authorize("admin"), createUser);
router.get("/", auth, authorize("admin"), getUsers);
router.get("/:id", auth, getUser);
router.put("/:id", auth, editUser);
router.delete("/:id", auth, removeUser);

export default router;
