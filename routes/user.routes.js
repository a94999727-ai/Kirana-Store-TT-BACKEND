
import express from "express";

import {
  getProfile,
  updateProfile,
} from "../controllers/user.controller.js";

import authValidation from "../middlewares/auth.middleware.js";

const router = express.Router();

// Protected profile routes
router.get("/profile", authValidation, getProfile);

router.put("/profile", authValidation, updateProfile);

export default router;
