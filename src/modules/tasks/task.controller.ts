import type { Request, Response } from "express";
import { getRouteParam } from "../../utils/routeParam.js";
import {
  createTask as insertTask,
  deleteTaskForUser,
  getTaskByIdForUser,
  getTasksByUserId,
  updateTaskForUser,
} from "./task.service.js";

const getAuthenticatedUserId = (req: Request, res: Response) => {
  const userId = req.user?.userId;

  if (!userId) {
    res.status(401).json({ message: "Authentication required" });
    return null;
  }

  return userId;
};

const isValidDescription = (description: unknown) =>
  description === undefined ||
  description === null ||
  typeof description === "string";

export const createTask = async (req: Request, res: Response) => {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  const { title, description } = req.body ?? {};

  if (typeof title !== "string" || title.trim().length === 0) {
    res.status(400).json({ message: "A non-empty title is required" });
    return;
  }

  if (!isValidDescription(description)) {
    res.status(400).json({ message: "Description must be a string or null" });
    return;
  }

  const task = await insertTask(
    userId,
    title.trim(),
    typeof description === "string" ? description : null,
  );

  res.status(201).json({ task });
};

export const getTasks = async (req: Request, res: Response) => {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  const tasks = await getTasksByUserId(userId);
  res.status(200).json({ tasks });
};

export const getTask = async (req: Request, res: Response) => {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  const taskId = getRouteParam(req.params.id);
  if (!taskId) {
    res.status(400).json({ message: "Invalid task ID" });
    return;
  }

  const task = await getTaskByIdForUser(taskId, userId);
  if (!task) {
    res.status(404).json({ message: "Task not found" });
    return;
  }

  res.status(200).json({ task });
};

export const updateTask = async (req: Request, res: Response) => {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  const taskId = getRouteParam(req.params.id);
  if (!taskId) {
    res.status(400).json({ message: "Invalid task ID" });
    return;
  }

  const { title, description, is_completed: isCompleted } = req.body ?? {};

  if (typeof title !== "string" || title.trim().length === 0) {
    res.status(400).json({ message: "A non-empty title is required" });
    return;
  }

  if (typeof isCompleted !== "boolean") {
    res.status(400).json({ message: "is_completed must be a boolean" });
    return;
  }

  if (!isValidDescription(description)) {
    res.status(400).json({ message: "Description must be a string or null" });
    return;
  }

  const task = await updateTaskForUser(
    taskId,
    userId,
    title.trim(),
    typeof description === "string" ? description : null,
    isCompleted,
  );

  if (!task) {
    res.status(404).json({ message: "Task not found" });
    return;
  }

  res.status(200).json({ task });
};

export const deleteTask = async (req: Request, res: Response) => {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  const taskId = getRouteParam(req.params.id);
  if (!taskId) {
    res.status(400).json({ message: "Invalid task ID" });
    return;
  }

  const deleted = await deleteTaskForUser(taskId, userId);
  if (!deleted) {
    res.status(404).json({ message: "Task not found" });
    return;
  }

  res.status(204).end();
};
