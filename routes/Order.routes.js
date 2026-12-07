
import express from "express";

import authValidation from "../middlewares/auth.middleware.js";
import { adminMiddleware } from "../middlewares/admin.middleware.js";

import {
  createOrder,
  getMyOrders,
  getSingleOrder,
  getAllOrders,
  updateOrderStatus,
  getOrderStats,
} from "../controllers/Order.controller.js";

const router = express.Router();

// Customer Routes
router.post("/create", authValidation, createOrder);
router.get("/my-orders", authValidation, getMyOrders);

// Admin Routes
router.get(
  "/admin/all",
  authValidation,
  adminMiddleware,
  getAllOrders
);

router.get(
  "/admin/stats",
  authValidation,
  adminMiddleware,
  getOrderStats
);

router.patch(
  "/admin/:id/status",
  authValidation,
  adminMiddleware,
  updateOrderStatus
);

// Customer Single Order
router.get("/:id", authValidation, getSingleOrder);

export default router;
