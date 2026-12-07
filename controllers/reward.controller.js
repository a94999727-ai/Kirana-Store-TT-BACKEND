import User from "../models/User.model.js";
import Reward from "../models/reward.model.js";
import RewardTransaction from "../models/RewardTransaction.model.js";

import { redeemRewardPoints } from "../services/reward.service.js";

// 1. Get Reward Wallet
export const getRewardWallet = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;

    const user = await User.findById(userId).select("rewardPoints");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const totalEarned = await RewardTransaction.aggregate([
      {
        $match: {
          userId: user._id,
          type: "earn",
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$points" },
        },
      },
    ]);

    const totalRedeemed = await RewardTransaction.aggregate([
      {
        $match: {
          userId: user._id,
          type: "redeem",
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$points" },
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      data: {
        availablePoints: user.rewardPoints,
        totalEarned: totalEarned[0]?.total || 0,
        totalRedeemed: totalRedeemed[0]?.total || 0,
        pointValue: 0.1,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 2. Get Available Rewards
export const getAvailableRewards = async (req, res) => {
  try {
    const rewards = await Reward.find({
      isActive: true,
    }).sort({ pointsRequired: 1 });

    return res.status(200).json({
      success: true,
      rewards,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 3. Get Reward History
export const getRewardHistory = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;

    const history = await RewardTransaction.find({
      userId,
    })
      .sort({ createdAt: -1 })
      .limit(50);

    return res.status(200).json({
      success: true,
      history,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 4. Redeem Reward
export const redeemReward = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const { rewardId } = req.body;

    if (!rewardId) {
      return res.status(400).json({
        success: false,
        message: "Reward ID is required.",
      });
    }

    const result = await redeemRewardPoints({
      userId,
      rewardId,
    });

    return res.status(200).json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};