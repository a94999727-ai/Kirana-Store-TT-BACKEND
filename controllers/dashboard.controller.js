
import Product from "../models/Product.model.js";
import Order from "../models/Order.model.js";

// =====================================
// 1. Dashboard Stats
// =====================================

export const getDashboardStats = async (req, res) => {
  try {
    const totalProducts = await Product.countDocuments({
      isActive: true,
    });

    const totalOrders = await Order.countDocuments();

    const lowStock = await Product.countDocuments({
      isActive: true,
      stock: { $lte: 10 },
    });

    const revenueResult = await Order.aggregate([
      {
        $match: {
          paymentStatus: "PAID",
          orderStatus: { $ne: "CANCELLED" },
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalAmount" },
        },
      },
    ]);

    const totalRevenue = revenueResult[0]?.totalRevenue || 0;

    return res.status(200).json({
      success: true,
      stats: {
        totalProducts,
        totalOrders,
        lowStock,
        totalRevenue,
      },
    });
  } catch (error) {
    console.error("Dashboard Stats Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard stats.",
    });
  }
};

// =====================================
// 2. Recent Orders
// =====================================

export const getRecentOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select(
        "orderNumber shippingAddress items totalAmount paymentStatus orderStatus createdAt"
      );

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    console.error("Recent Orders Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch recent orders.",
    });
  }
};

// =====================================
// 3. Top Stock Products
// =====================================

export const getTopStock = async (req, res) => {
  try {
    const products = await Product.find({
      isActive: true,
    })
      .sort({ stock: -1 })
      .limit(5)
      .select("name category stock price image unit");

    return res.status(200).json({
      success: true,
      products,
    });
  } catch (error) {
    console.error("Top Stock Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch stock products.",
    });
  }
};

// =====================================
// 4. Weekly Sales Chart
// =====================================

export const getSalesChart = async (req, res) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const sales = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: sevenDaysAgo },
          paymentStatus: "PAID",
          orderStatus: { $ne: "CANCELLED" },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
            },
          },
          sales: { $sum: "$totalAmount" },
        },
      },
      {
        $sort: { _id: 1 },
      },
    ]);

    return res.status(200).json({
      success: true,
      sales,
    });
  } catch (error) {
    console.error("Sales Chart Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch sales chart.",
    });
  }
};

// =====================================
// 5. Category Chart
// =====================================

export const getCategoryChart = async (req, res) => {
  try {
    const categories = await Product.aggregate([
      {
        $match: {
          isActive: true,
        },
      },
      {
        $group: {
          _id: "$category",
          totalProducts: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          name: "$_id",
          sales: "$totalProducts",
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      categories,
    });
  } catch (error) {
    console.error("Category Chart Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch category chart.",
    });
  }
};

// =====================================
// 6. Dashboard Notifications
// =====================================

export const getDashboardNotifications = async (req, res) => {
  try {
    const lowStockProducts = await Product.find({
      isActive: true,
      stock: { $lte: 10 },
    })
      .sort({ stock: 1 })
      .limit(5)
      .select("name stock");

    const recentOrders = await Order.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select("orderNumber createdAt");

    const notifications = [
      ...lowStockProducts.map((product) => ({
        id: `stock-${product._id}`,
        title: "Low Stock Alert",
        message: `${product.name} has only ${product.stock} units left.`,
        createdAt: new Date(),
        unread: true,
      })),

      ...recentOrders.map((order) => ({
        id: `order-${order._id}`,
        title: "New Order",
        message: `Order ${order.orderNumber} has been received.`,
        createdAt: order.createdAt,
        unread: true,
      })),
    ];

    notifications.sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    return res.status(200).json({
      success: true,
      notifications: notifications.slice(0, 10),
    });
  } catch (error) {
    console.error("Dashboard Notifications Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch notifications.",
    });
  }
};


