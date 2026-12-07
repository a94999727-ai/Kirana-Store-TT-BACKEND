
import express from "express";

import {
  addStock,
  adjustStock,
  getStockHistory,
} from "../controllers/stock.controller.js";

import  authMiddleware  from "../middlewares/auth.middleware.js";
import { adminMiddleware } from "../middlewares/admin.middleware.js";

const router = express.Router();

// First authentication, then admin authorization
router.use(authMiddleware, adminMiddleware);

router.post("/add", addStock);
router.patch("/adjust", adjustStock);
router.get("/history", getStockHistory);

export default router;
