import { Router } from "express";
import { auth } from "../../middleware/auth.js";
import {
  authorize,
  authorizeUserOrAdmin,
} from "../../middleware/authorize.js";
import { getRouteParam } from "../../utils/routeParam.js";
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
router.get(
  "/:id",
  auth,
  authorizeUserOrAdmin((req) => getRouteParam(req.params.id)),
  getUser,
);
router.put("/:id", auth, authorize("admin"), editUser);
router.delete("/:id", auth, authorize("admin"), removeUser);

export default router;
