import type { Request, Response } from "express";
import { hashPassword } from "../../utils/password.js";
import {
  deleteUser,
  getAllUsers,
  getUserById,
  insertUser,
  updateUser,
} from "./user.service.js";

export const createUser = async (req: Request, res: Response) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      res.status(400).json({
        message: "Name, email and password are required",
      });
      return;
    }

    const passwordHash = await hashPassword(password);

    const newUser = await insertUser(name, email, passwordHash, role);

    res.status(201).json({
      message: "User created successfully",
      user: newUser,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Something went wrong",
    });
  }
};

export const getUsers = async (req: Request, res: Response) => {
  try {
    console.log(req);

    const users = await getAllUsers();

    res.status(200).json({
      message: "Users retrieved successfully",
      users,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to retrieve users",
    });
  }
};

export const getUser = async (req: Request, res: Response) => {
  try {
    const user = await getUserById(req.params.id!);

    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    res.status(200).json({ user });
  } catch {
    res.status(500).json({ message: "Failed to retrieve user" });
  }
};

export const editUser = async (req: Request, res: Response) => {
  try {
    const { name, email, role } = req.body;
    const user = await updateUser(req.params.id!, name, email, role);

    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    res.status(200).json({ message: "User updated", user });
  } catch {
    res.status(500).json({ message: "Failed to update user" });
  }
};

export const removeUser = async (req: Request, res: Response) => {
  try {
    const user = await deleteUser(req.params.id!);

    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    res.status(200).json({ message: "User deleted successfully" });
  } catch {
    res.status(500).json({ message: "Failed to delete user" });
  }
};
