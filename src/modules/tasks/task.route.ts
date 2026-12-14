import { Router } from "express";
import { auth } from "../../middleware/auth.js";
import {
  createTask,
  deleteTask,
  getTask,
  getTasks,
  updateTask,
} from "./task.controller.js";

const router = Router();

router.use(auth);

router.post("/", createTask);
router.get("/", getTasks);
router.get("/:id", getTask);
router.put("/:id", updateTask);
router.delete("/:id", deleteTask);

export default router;
