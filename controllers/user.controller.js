
import {
  getProfileService,
  updateProfileService,
} from "../services/user.service.js";

// GET PROFILE CONTROLLER
export const getProfile = async (req, res) => {
  try {
    const user = await getProfileService(req.user.id);

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("GET PROFILE ERROR:", error.message);

    return res.status(
      error.message === "User not found" ? 404 : 500
    ).json({
      success: false,
      message:
        error.message === "User not found"
          ? error.message
          : "Unable to fetch profile",
    });
  }
};


// UPDATE PROFILE CONTROLLER
export const updateProfile = async (req, res) => {
  try {
    const user = await updateProfileService(
      req.user.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    console.error("UPDATE PROFILE ERROR:", error.message);

    const statusCode =
      error.message === "User not found" ? 404 :
      error.message === "Name and phone are required" ? 400 :
      500;

    return res.status(statusCode).json({
      success: false,
      message:
        statusCode === 500
          ? "Unable to update profile"
          : error.message,
    });
  }
};
