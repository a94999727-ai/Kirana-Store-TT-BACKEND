
import User from "../models/User.model.js";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { sendResetPasswordEmail } from "./email.service.js";

export const registerService = async (userData) => {
  const { name, email, phone, password } = userData;

  const normalizedEmail = email.toLowerCase().trim();

  const existingUser = await User.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    throw new Error("Email already registered");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    email: normalizedEmail,
    phone,
    password: hashedPassword,
    role: "user",
  });

  return user;
};


// Login Service

export const loginService = async (email, password) => {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({
    email: normalizedEmail,
  });

  if (!user) {
    throw new Error("Invalid email or password");
  }

  if (!user.isActive) {
    throw new Error("Your account is inactive");
  }

  const isPasswordMatch = await bcrypt.compare(
    password,
    user.password
  );

  if (!isPasswordMatch) {
    throw new Error("Invalid email or password");
  }

  return user;
};


// Forgot Password Service

export const forgotPasswordService = async (email) => {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({
    email: normalizedEmail,
    isActive: true,
  });

  // Email exists nahi karta to silently return
  if (!user) {
    return;
  }

  // Random token generate
  const resetToken = crypto.randomBytes(32).toString("hex");

  // Token ka hash
  const hashedToken = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");

  // Database me hash save
  user.resetPasswordToken = hashedToken;

  // 15 minutes expiry
  user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;

  await user.save();

  // Frontend reset URL
  const resetURL =
    `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;

try {
  await sendResetPasswordEmail(user.email, resetURL);

} catch (error) {

  console.error("EMAIL ERROR DETAILS:", error.message);
  console.error("EMAIL ERROR CODE:", error.code);

  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;

  await user.save();

  throw new Error("Email could not be sent");
}
};


// Reset Password Service

export const resetPasswordService = async (
  token,
  newPassword
) => {
  // Received token ko hash karo
  const hashedToken = crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");

  // Valid token aur expiry check
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: Date.now() },
    isActive: true,
  });

  if (!user) {
    throw new Error("Invalid or expired reset token");
  }

  // New password hash
  user.password = await bcrypt.hash(newPassword, 10);

  // Token ko one-time use ke baad remove
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;

  await user.save();
};




 
// Update User Delivery Address

export const updateAddressService = async (userId, addressData) => {
  const { address, city, pincode } = addressData;

  const user = await User.findById(userId);

  if (!user) {
    throw new Error("User not found");
  }

  user.address = {
    address,
    city,
    pincode,
  };

  await user.save();

  return user;
};
