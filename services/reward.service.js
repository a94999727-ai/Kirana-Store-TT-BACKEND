import User from "../models/User.model.js";
import Reward from "../models/reward.model.js";
import RewardTransaction from "../models/RewardTransaction.model.js";

// Earn points from a qualifying order
export const earnOrderPoints = async ({
  userId,
  orderId,
  eligibleAmount,
}) => {
  if (!userId || !orderId || eligibleAmount <= 0) {
    throw new Error("Invalid reward information.");
  }

  // 1. Check whether points were already awarded for this order
  const existingTransaction = await RewardTransaction.findOne({
    userId,
    orderId,
    type: "earn",
  });

  if (existingTransaction) {
    throw new Error("Points have already been awarded for this order.");
  }

  // 2. Calculate points
  // Every ₹100 = 10 points
  const points = Math.floor(eligibleAmount / 100) * 10;

  if (points <= 0) {
    return {
      points: 0,
      message: "Order is not eligible for reward points.",
    };
  }

  // 3. Add points to user
  const updatedUser = await User.findByIdAndUpdate(
    userId,
    {
      $inc: { rewardPoints: points },
    },
    { new: true }
  );

  if (!updatedUser) {
    throw new Error("User not found.");
  }

  // 4. Save transaction history
  try {
    await RewardTransaction.create({
      userId,
      type: "earn",
      points,
      description: `Reward points from order ${orderId}`,
      orderId,
    });
  } catch (error) {
    // Compensate if transaction record creation fails
    await User.findByIdAndUpdate(userId, {
      $inc: { rewardPoints: -points },
    });

    throw error;
  }

  // 5. Return result
  return {
    points,
    balance: updatedUser.rewardPoints,
    message: "Reward points added successfully.",
  };
};

// Redeem Reward
export const redeemRewardPoints = async ({
  userId,
  rewardId,
}) => {
  // 1. Find available reward
  const reward = await Reward.findOne({
    _id: rewardId,
    isActive: true,
  });

  if (!reward) {
    throw new Error("Reward not found or inactive.");
  }

  // 2. Deduct points only if sufficient balance exists
  const updatedUser = await User.findOneAndUpdate(
    {
      _id: userId,
      rewardPoints: { $gte: reward.pointsRequired },
    },
    {
      $inc: { rewardPoints: -reward.pointsRequired },
    },
    { new: true }
  );

  if (!updatedUser) {
    throw new Error("Insufficient reward points.");
  }

  // 3. Save redemption transaction
  try {
    await RewardTransaction.create({
      userId,
      type: "redeem",
      points: reward.pointsRequired,
      description: `Redeemed ${reward.title}`,
      rewardId: reward._id,
    });
  } catch (error) {
    // Restore points if transaction creation fails
    await User.findByIdAndUpdate(userId, {
      $inc: { rewardPoints: reward.pointsRequired },
    });

    throw error;
  }

  // 4. Return result
  return {
    reward: reward.title,
    discountAmount: reward.discountAmount,
    pointsUsed: reward.pointsRequired,
    balance: updatedUser.rewardPoints,
    message: "Reward redeemed successfully.",
  };
};