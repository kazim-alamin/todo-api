import { Router } from "express";
import { auth } from "../../middleware/auth.js";
import { authorizeUserOrAdmin } from "../../middleware/authorize.js";
import { getRouteParam } from "../../utils/routeParam.js";
import { createNewProfile, getUserProfile } from "./profile.controller.js";

const router = Router();

router.post(
  "/",
  auth,
  authorizeUserOrAdmin((req) => req.body?.userId),
  createNewProfile,
);
router.get(
  "/:userId",
  auth,
  authorizeUserOrAdmin((req) => getRouteParam(req.params.userId)),
  getUserProfile,
);

export default router;
