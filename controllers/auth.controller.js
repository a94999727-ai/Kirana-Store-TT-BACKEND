
import {
  registerService,
  loginService,
  forgotPasswordService,
  resetPasswordService,
  updateAddressService,
} from "../services/auth.service.js";

import jwt from "jsonwebtoken";

// ================= REGISTER USER =================

export const registerUser = async (req, res) => {
  try {
    console.log("Register controller reached!");
    console.log("Request body:", req.body);

    const { name, email, phone, password } = req.body;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    const user = await registerService({
      name,
      email,
      phone,
      password,
    });

    console.log("User successfully created!");

    return res.status(201).json({
      message: "User registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });

  } catch (error) {
    console.log("REGISTER ERROR:", error.message);

    return res.status(
      error.message === "Email already registered" ? 409 : 500
    ).json({
      message: error.message,
    });
  }
};


// ================= LOGIN USER =================

export const loginController = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await loginService(email, password);

    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      }
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite:
        process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token: token,

      // User details frontend ko bhejna
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,

        address: {
          address: user.address?.address || "",
          city: user.address?.city || "",
          pincode: user.address?.pincode || "",
        },

        role: user.role,
      },
    });

  } catch (error) {
    const statusCode =
      error.message === "Your account is inactive" ? 403 : 401;

    return res.status(statusCode).json({
      success: false,
      message: error.message || "Login failed",
    });
  }
};


// ================= LOGOUT USER =================

export const logoutController = async (req, res) => {
  try {
    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite:
        process.env.NODE_ENV === "production" ? "none" : "lax",
    });

    return res.status(200).json({
      success: true,
      message: "Logout successful",
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Logout failed",
    });
  }
};


// ================= FORGOT PASSWORD =================

export const forgotPasswordController = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    await forgotPasswordService(email);

    return res.status(200).json({
      success: true,
      message:
        "If an account exists with this email, a reset link has been sent.",
    });

  } catch (error) {
    console.error("FORGOT PASSWORD ERROR:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to process request. Please try again later.",
    });
  }
};


// ================= RESET PASSWORD =================

export const resetPasswordController = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Token and new password are required",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    await resetPasswordService(token, newPassword);

    return res.status(200).json({
      success: true,
      message: "Password reset successfully",
    });

  } catch (error) {
    console.error("RESET PASSWORD ERROR:", error.message);

    const isInvalidToken =
      error.message === "Invalid or expired reset token";

    return res.status(isInvalidToken ? 400 : 500).json({
      success: false,
      message: isInvalidToken
        ? error.message
        : "Unable to reset password. Please try again.",
    });
  }
};


// ================= UPDATE DELIVERY ADDRESS =================

export const updateAddressController = async (req, res) => {
  try {
    const { address, city, pincode } = req.body;

    if (!address || !city || !pincode) {
      return res.status(400).json({
        success: false,
        message: "All address fields are required",
      });
    }

    if (!/^\d{6}$/.test(String(pincode))) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid 6 digit pincode",
      });
    }

    const user = await updateAddressService(
      req.user.id,
      { address, city, pincode }
    );

    return res.status(200).json({
      success: true,
      message: "Address updated successfully",

      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,

        address: {
          address: user.address?.address || "",
          city: user.address?.city || "",
          pincode: user.address?.pincode || "",
        },
      },
    });

  } catch (error) {
    console.error("UPDATE ADDRESS ERROR:", error.message);

    return res.status(500).json({
      success: false,
      message: error.message || "Address update failed",
    });
  }
};
