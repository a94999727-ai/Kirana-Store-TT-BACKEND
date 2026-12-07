import jwt from "jsonwebtoken";


const authValidation = (req, res, next) => {
  try {
    // Cookie se token check karo
    let token = req.cookies?.token;

    // Agar cookie mein token nahi hai,
    // toh Authorization header se check karo
    if (!token && req.headers.authorization) {
      token = req.headers.authorization.split(" ")[1];
    }

    // Token nahi mila
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Access denied. Token not found.",
      });
    }

    // Token verify karo
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // User information request mein attach karo
    req.user = decoded;

    // Agle middleware/controller par jao
    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

export default authValidation;