import type { Request, Response } from "express";
import { getRouteParam } from "../../utils/routeParam.js";
import {
  createProfile,
  getProfileByUserId,
} from "./profile.service.js";

export const createNewProfile = async (
  req: Request,
  res: Response
) => {
  try {
    const { userId, bio, phone, address } = req.body;

    if (!userId) {
      res.status(400).json({
        message: "User ID is required",
      });
      return;
    }

    const profile = await createProfile(
      userId,
      bio ?? null,
      phone ?? null,
      address ?? null
    );

    res.status(201).json({
      message: "Profile created successfully",
      profile,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to create profile",
    });
  }
};

export const getUserProfile = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = getRouteParam(req.params.userId);

    if (!userId) {
      res.status(400).json({
        message: "Invalid user ID",
      });
      return;
    }

    const profile = await getProfileByUserId(userId);

    if (!profile) {
      res.status(404).json({
        message: "Profile not found",
      });
      return;
    }

    res.status(200).json({
      message: "Profile retrieved successfully",
      profile,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to retrieve profile",
    });
  }
};