import express from "express";

import {
  createProduct,
  getAllProducts,
  getSingleProduct,
  updateProduct,
  deleteProduct,
  updateStock,
  searchProducts,
} from "../controllers/Product.controller.js";

import authValidation from "../middlewares/auth.middleware.js";
import { adminMiddleware } from "../middlewares/admin.middleware.js";
const router = express.Router();

// ==========================
// Public Routes
// ==========================

// Search Products
router.get("/search", searchProducts);

// Get All Products
router.get("/", getAllProducts);

// Get Single Product
router.get("/:id", getSingleProduct);


// ==========================
// Admin Protected Routes
// ==========================

// Create Product
router.post("/", authValidation, adminMiddleware, createProduct);

// Update Full Product
router.put("/:id", authValidation, adminMiddleware, updateProduct);

// Update Only Stock
router.patch("/:id/stock", authValidation, adminMiddleware, updateStock);

// Delete Product
router.delete("/:id", authValidation, adminMiddleware, deleteProduct);

export default router;