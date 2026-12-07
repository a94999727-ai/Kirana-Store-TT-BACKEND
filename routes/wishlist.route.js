
import express from "express";

import authValidation from "../middlewares/auth.middleware.js";

import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} from "../controllers/wishlist.controller.js";

const router = express.Router();

// Fetch Wishlist
router.get("/", authValidation, getWishlist);

// Add Product
router.post("/:productId", authValidation, addToWishlist);

// Remove Product
router.delete("/:productId", authValidation, removeFromWishlist);

export default router;
