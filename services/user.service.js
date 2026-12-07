
import User from "../models/User.model.js";

// GET PROFILE SERVICE
export const getProfileService = async (userId) => {
  const user = await User.findById(userId).select(
    "-password -resetPasswordToken -resetPasswordExpires"
  );

  if (!user) {
    throw new Error("User not found");
  }

  return user;
};


// UPDATE PROFILE SERVICE
export const updateProfileService = async (userId, profileData) => {
  const { name, phone } = profileData;

  if (!name || !phone) {
    throw new Error("Name and phone are required");
  }

  const user = await User.findById(userId);

  if (!user) {
    throw new Error("User not found");
  }

  user.name = name.trim();
  user.phone = phone.trim();

  await user.save();

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
};
