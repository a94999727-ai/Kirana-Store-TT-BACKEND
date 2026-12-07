
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/Product.routes.js";
import userRoutes from "./routes/user.routes.js";
import wishlistRoutes from "./routes/wishlist.route.js";
import contactRoutes from "./routes/contact.routes.js";

import rewardRoutes from "./routes/reward.route.js";

import orderRoutes from "./routes/Order.routes.js";

import dashboardRoutes from "./routes/dashboard.routes.js";

import stockRoutes from "./routes/stock.routes.js";

import reportRoutes from "./routes/report.route.js";

const app = express();

// Middleware
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

// Auth routes
app.use("/api/auth", authRoutes);

// Product Routes
app.use("/api/products", productRoutes);

// User profile routes
app.use("/api/users", userRoutes);

// Wishlist
app.use("/api/wishlist", wishlistRoutes);

// Contact Routes
app.use("/api/contact", contactRoutes);

//Reward Routes
app.use("/api/rewards", rewardRoutes);

//order routes
app.use("/api/orders", orderRoutes);

//dashboard
app.use("/api/dashboard", dashboardRoutes);

//history
app.use("/api/stock", stockRoutes);

//report ke lie 
app.use("/api/reports", reportRoutes);

app.get("/", (req, res) => {
  res.send("Backend is running");
});

export default app;
