import express from "express";

import {
  getDashboardStats,
  getRecentOrders,
  getTopStock,
  getSalesChart,
  getCategoryChart,
  getDashboardNotifications,
} from "../controllers/dashboard.controller.js";

import authValidation from "../middlewares/auth.middleware.js";
import { adminMiddleware } from "../middlewares/admin.middleware.js";

const router = express.Router();

// Protect all dashboard routes
router.use(authValidation, adminMiddleware);

// Dashboard Stats
router.get("/stats", getDashboardStats);

// Recent Orders
router.get("/recent-orders", getRecentOrders);

// Top Stock Products
router.get("/top-stock", getTopStock);

// Weekly Sales Chart
router.get("/sales-chart", getSalesChart);

// Category Chart
router.get("/category-chart", getCategoryChart);

// Notifications
router.get("/notifications", getDashboardNotifications);

export default router;
