
import mongoose from "mongoose";

import Order from "../models/Order.model.js";
import Product from "../models/Product.model.js";
import User from "../models/User.model.js";
import History from "../models/History.model.js";

import {
  sendOrderConfirmationEmail,
} from "../services/email.service.js";


// ==========================================
// 1. CREATE A NEW COD ORDER
// ==========================================

export const createOrder = async (req, res) => {
  const deductedItems = [];

  try {
    // Get logged-in user ID
    const userId =
      req.user?.userId || req.user?.id || req.user?._id;

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized user.",
      });
    }

    // Get request data
    const { items, shippingAddress, paymentMethod } = req.body;

    // Only COD enabled
    if (paymentMethod !== "COD") {
      return res.status(400).json({
        success: false,
        message: "Online payment is not available yet.",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty.",
      });
    }

    // Validate shipping address
    if (!shippingAddress) {
      return res.status(400).json({
        success: false,
        message: "Shipping address is required.",
      });
    }

    const {
      fullName,
      phone,
      address,
      city,
      state,
      pincode,
    } = shippingAddress;

    if (
      !fullName ||
      !phone ||
      !address ||
      !city ||
      !state ||
      !pincode
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide complete shipping details.",
      });
    }

    // Combine duplicate products
    const cartMap = new Map();

    for (const item of items) {
      const productId = item.productId || item._id;
      const quantity = Number(item.quantity);

      if (
        !productId ||
        !mongoose.Types.ObjectId.isValid(productId) ||
        !Number.isInteger(quantity) ||
        quantity < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid cart item.",
        });
      }

      const id = productId.toString();

      cartMap.set(
        id,
        (cartMap.get(id) || 0) + quantity
      );
    }

    // Verify products and deduct stock
    const verifiedItems = [];
    let subtotal = 0;

    for (const [productId, quantity] of cartMap) {
      const product = await Product.findById(productId);

      if (!product || product.isActive === false) {
        throw new Error("PRODUCT_UNAVAILABLE");
      }

      // Atomically deduct stock
      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: productId,
          stock: { $gte: quantity },
          isActive: { $ne: false },
        },
        {
          $inc: { stock: -quantity },
        },
        {
          new: true,
        }
      );

      if (!updatedProduct) {
        throw new Error("INSUFFICIENT_STOCK");
      }

      // Calculate previous and new stock
      const previousStock = updatedProduct.stock + quantity;
      const newStock = updatedProduct.stock;

      // Save deducted items for rollback and history
      deductedItems.push({
        productId,
        quantity,
        previousStock,
        newStock,
        productName: updatedProduct.name,
        sku: updatedProduct.sku || "",
        category: updatedProduct.category || "",
      });

      // Calculate price using database value
      const itemTotal = updatedProduct.price * quantity;
      subtotal += itemTotal;

      verifiedItems.push({
        productId: updatedProduct._id,
        name: updatedProduct.name,
        price: updatedProduct.price,
        quantity,
        image: updatedProduct.image || "",
      });
    }

    // Calculate total amount
    const deliveryCharge = subtotal >= 500 ? 0 : 40;
    const discount = 0;

    const totalAmount =
      subtotal + deliveryCharge - discount;

    // Generate order number
    const orderNumber = `KTT-${Date.now()}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;

    // Create COD order
    const order = await Order.create({
      orderNumber,
      userId,
      items: verifiedItems,

      shippingAddress: {
        fullName,
        phone,
        address,
        city,
        state,
        pincode,
      },

      subtotal,
      deliveryCharge,
      discount,
      totalAmount,

      paymentMethod: "COD",
      paymentStatus: "PENDING",
      orderStatus: "PLACED",

      stockDeducted: true,
    });

    // ==========================================
    // SAVE STOCK SOLD HISTORY
    // ==========================================

    try {
      const historyRecords = deductedItems.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        category: item.category,

        type: "Stock Sold",

        quantity: item.quantity,
        previousStock: item.previousStock,
        newStock: item.newStock,

        reason: "Product sold through customer order",
        reference: order.orderNumber,

        user: "Customer Order",
      }));

      await History.insertMany(historyRecords);

      console.log("Stock Sold history saved successfully.");

    } catch (historyError) {
      console.error(
        "Stock History Error:",
        historyError.message
      );
    }

    // Send order confirmation email
    // Email failure will NOT cancel the order
    try {
      const customer = await User.findById(userId)
      .select("name email");

      if (customer?.email) {
        await sendOrderConfirmationEmail({
          email: customer.email,
          name: customer.name,
          order,
        });

        console.log(
          "Order confirmation email sent to:",
          customer.email
        );
      } else {
        console.log("Customer email not found.");
      }
    } catch (emailError) {
      console.error(
        "Order Email Error:",
        emailError.message
      );
    }

    // Send response
    return res.status(201).json({
      success: true,
      message: "COD order placed successfully.",
      order,
    });

  } catch (error) {
    console.error("Create Order Error:", error.message);

    // Restore stock if order creation fails
    for (const item of deductedItems) {
      try {
        await Product.updateOne(
          { _id: item.productId },
          {
            $inc: { stock: item.quantity },
          }
        );
      } catch (restoreError) {
        console.error(
          "Stock Restore Error:",
          restoreError.message
        );
      }
    }

    if (error.message === "PRODUCT_UNAVAILABLE") {
      return res.status(400).json({
        success: false,
        message: "A product in your cart is unavailable.",
      });
    }

    if (error.message === "INSUFFICIENT_STOCK") {
      return res.status(400).json({
        success: false,
        message: "Insufficient stock for one of your products.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Something went wrong while creating your order.",
    });
  }
};


// ==========================================
// 2. GET LOGGED-IN USER'S ORDERS
// ==========================================

export const getMyOrders = async (req, res) => {
  try {
    const userId =
      req.user?.userId || req.user?.id || req.user?._id;

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized user.",
      });
    }

    const orders = await Order.find({ userId })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      totalOrders: orders.length,
      orders,
    });

  } catch (error) {
    console.error("Get My Orders Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch your orders.",
    });
  }
};


// ==========================================
// 3. GET SINGLE ORDER DETAILS
// ==========================================

export const getSingleOrder = async (req, res) => {
  try {
    const userId =
      req.user?.userId || req.user?.id || req.user?._id;

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized user.",
      });
    }

    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await Order.findOne({
      _id: id,
      userId,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order details fetched successfully.",
      order,
    });

  } catch (error) {
    console.error("Get Single Order Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch order details.",
    });
  }
};


// ==========================================
// 4. GET ALL ORDERS (ADMIN)
// ==========================================

export const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("userId", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      totalOrders: orders.length,
      orders,
    });

  } catch (error) {
    console.error("Get All Orders Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch all orders.",
    });
  }
};


// ==========================================
// 5. UPDATE ORDER STATUS (ADMIN)
// ==========================================

export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    let { orderStatus } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const statusMap = {
      Pending: "PLACED",
      Processing: "PROCESSING",
      Delivered: "DELIVERED",
      Cancelled: "CANCELLED",
    };

    orderStatus = statusMap[orderStatus] || orderStatus;

    const allowedStatuses = [
      "PLACED",
      "CONFIRMED",
      "PROCESSING",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED",
    ];

    if (!allowedStatuses.includes(orderStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status.",
      });
    }

    const updateData = { orderStatus };

    if (orderStatus === "CANCELLED") {
      updateData.cancelledAt = new Date();
    } else {
      updateData.cancelledAt = null;
    }

    const order = await Order.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully.",
      order,
    });

  } catch (error) {
    console.error("Update Order Status Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update order status.",
    });
  }
};


// ==========================================
// 6. GET ORDER STATISTICS (ADMIN)
// ==========================================

export const getOrderStats = async (req, res) => {
  try {
    const [
      totalOrders,
      pendingOrders,
      processingOrders,
      deliveredOrders,
      cancelledOrders,
    ] = await Promise.all([
      Order.countDocuments(),

      Order.countDocuments({
        orderStatus: { $in: ["PLACED", "CONFIRMED"] },
      }),

      Order.countDocuments({
        orderStatus: { $in: ["PROCESSING", "SHIPPED"] },
      }),

      Order.countDocuments({
        orderStatus: "DELIVERED",
      }),

      Order.countDocuments({
        orderStatus: "CANCELLED",
      }),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalOrders,
        pendingOrders,
        processingOrders,
        deliveredOrders,
        cancelledOrders,
      },
    });

  } catch (error) {
    console.error("Order Stats Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch order statistics.",
    });
  }
};
