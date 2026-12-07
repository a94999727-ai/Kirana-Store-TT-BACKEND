import express from "express";

import {
  getRewardWallet,
  getAvailableRewards,
  getRewardHistory,
  redeemReward,
} from "../controllers/reward.controller.js";

import authMiddleware from "../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/", authMiddleware, getRewardWallet);

router.get("/catalog", authMiddleware, getAvailableRewards);

router.get("/history", authMiddleware, getRewardHistory);

router.post("/redeem", authMiddleware, redeemReward);

export default router;
