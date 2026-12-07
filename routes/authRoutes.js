import express from "express";

import {
  registerUser,
  loginController,
  logoutController,
  forgotPasswordController,
  resetPasswordController,
  updateAddressController,
} from "../controllers/auth.controller.js";

import authMiddleware  from "../middlewares/auth.middleware.js";


import { registerValidation } from "../validations/auth.validation.js";
import { loginValidator } from "../validations/login.validation.js";

const router = express.Router();

// Register
router.post("/register", registerValidation, registerUser);

// Login
router.post("/login", loginValidator, loginController);

// Logout
router.post("/logout", logoutController);

// Forgot Password
router.post("/forgot-password", forgotPasswordController);

// Reset Password
router.post("/reset-password", resetPasswordController);

// Update Address
router.put(
  "/update-address",
  authMiddleware,
  updateAddressController
);

export default router;
