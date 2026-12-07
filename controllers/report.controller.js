
import Order from "../models/Order.model.js";
import Product from "../models/Product.model.js";

// Date key: YYYY-MM-DD
const getDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// Get report date range
const getReportDates = (period) => {
  const endDate = new Date();
  const startDate = new Date();

  if (period === "30days") {
    startDate.setDate(startDate.getDate() - 29);
  } else if (period === "90days") {
    startDate.setDate(startDate.getDate() - 89);
  } else if (period === "year") {
    startDate.setMonth(startDate.getMonth() - 11);
    startDate.setDate(1);
  } else {
    startDate.setDate(startDate.getDate() - 6);
  }

  startDate.setHours(0, 0, 0, 0);

  return { startDate, endDate };
};

// GET BUSINESS REPORTS
export const getBusinessReports = async (req, res) => {
  try {
    const period = req.query.period || "7days";

    const allowedPeriods = [
      "7days",
      "30days",
      "90days",
      "year",
    ];

    if (!allowedPeriods.includes(period)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report period",
      });
    }

    const { startDate, endDate } = getReportDates(period);

    // 1. Fetch orders
    const orders = await Order.find({
      createdAt: {
        $gte: startDate,
        $lte: endDate,
      },
    }).lean();

    // 2. Exclude cancelled orders from sales
    const salesOrders = orders.filter(
      (order) => order.orderStatus !== "CANCELLED"
    );

    // 3. Order status calculations
    const pendingOrders = orders.filter(
      (order) =>
        ["PLACED", "CONFIRMED"].includes(order.orderStatus)
    ).length;

    const processingOrders = orders.filter(
      (order) =>
        ["PROCESSING", "SHIPPED"].includes(order.orderStatus)
    ).length;

    const deliveredOrders = orders.filter(
      (order) => order.orderStatus === "DELIVERED"
    ).length;

    const cancelledOrders = orders.filter(
      (order) => order.orderStatus === "CANCELLED"
    ).length;

    // 4. Sales calculations
    const totalRevenue = salesOrders.reduce(
      (sum, order) =>
        sum + Number(order.totalAmount || 0),
      0
    );

    const productsSold = salesOrders.reduce(
      (sum, order) =>
        sum +
        (order.items || []).reduce(
          (itemSum, item) =>
            itemSum + Number(item.quantity || 0),
          0
        ),
      0
    );

    const averageOrderValue =
      salesOrders.length > 0
        ? totalRevenue / salesOrders.length
        : 0;

    // 5. Sales chart buckets
    const salesMap = new Map();

    if (period === "year") {
      for (let i = 0; i < 12; i++) {
        const date = new Date(startDate);
        date.setMonth(date.getMonth() + i);

        const key = `${date.getFullYear()}-${date.getMonth()}`;

        salesMap.set(key, {
          day: date.toLocaleString("en-IN", {
            month: "short",
          }),
          sales: 0,
          orders: 0,
        });
      }
    } else if (period === "90days") {
      for (let i = 0; i < 13; i++) {
        salesMap.set(`week-${i}`, {
          day: `Week ${i + 1}`,
          sales: 0,
          orders: 0,
        });
      }
    } else {
      const totalDays = period === "30days" ? 30 : 7;

      for (let i = 0; i < totalDays; i++) {
        const date = new Date(startDate);
        date.setDate(date.getDate() + i);

        salesMap.set(getDateKey(date), {
          day: date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
          }),
          sales: 0,
          orders: 0,
        });
      }
    }

    // 6. Fill sales chart
    salesOrders.forEach((order) => {
      const orderDate = new Date(order.createdAt);
      let key;

      if (period === "year") {
        key = `${orderDate.getFullYear()}-${orderDate.getMonth()}`;
      } else if (period === "90days") {
        const orderDay = new Date(
          orderDate.getFullYear(),
          orderDate.getMonth(),
          orderDate.getDate()
        );

        const difference = Math.floor(
          (orderDay - startDate) / (1000 * 60 * 60 * 24)
        );

        key = `week-${Math.floor(difference / 7)}`;
      } else {
        key = getDateKey(orderDate);
      }

      const bucket = salesMap.get(key);

      if (bucket) {
        bucket.sales += Number(order.totalAmount || 0);
        bucket.orders += 1;
      }
    });

    const salesChart = Array.from(salesMap.values());

    // 7. Top selling products
    const productSales = new Map();

    salesOrders.forEach((order) => {
      (order.items || []).forEach((item) => {
        const productId =
          item.productId?.toString() || item.name;

        const quantity = Number(item.quantity || 0);
        const revenue =
          Number(item.price || 0) * quantity;

        if (!productSales.has(productId)) {
          productSales.set(productId, {
            id: productId,
            name: item.name,
            category: "Other",
            quantitySold: 0,
            revenue: 0,
          });
        }

        const product = productSales.get(productId);

        product.quantitySold += quantity;
        product.revenue += revenue;
      });
    });

    // 8. Get product categories from database
    const productIds = [
      ...new Set(
        salesOrders.flatMap((order) =>
          (order.items || [])
            .map((item) => item.productId?.toString())
            .filter(Boolean)
        )
      ),
    ];

    const products = await Product.find({
      _id: { $in: productIds },
    })
      .select("name category")
      .lean();

    const categoryMap = new Map();

    products.forEach((product) => {
      categoryMap.set(
        product._id.toString(),
        product.category || "Other"
      );
    });

    productSales.forEach((product, id) => {
      product.category = categoryMap.get(id) || "Other";
    });

    // 9. Category sales
    const categorySales = new Map();

    productSales.forEach((product) => {
      categorySales.set(
        product.category,
        (categorySales.get(product.category) || 0) +
          product.revenue
      );
    });

    const topProducts = Array.from(productSales.values())
      .sort((a, b) => b.quantitySold - a.quantitySold)
      .slice(0, 5);

    const categories = Array.from(categorySales.entries())
      .map(([name, sales]) => ({
        name,
        sales,
      }))
      .sort((a, b) => b.sales - a.sales);

    // 10. Inventory report
    const inventoryProducts = await Product.find({
      isActive: { $ne: false },
    }).lean();

    const totalProducts = inventoryProducts.length;

    const inStock = inventoryProducts.filter(
      (product) => Number(product.stock) > 5
    ).length;

    const lowStock = inventoryProducts.filter(
      (product) =>
        Number(product.stock) > 0 &&
        Number(product.stock) <= 5
    ).length;

    const outOfStock = inventoryProducts.filter(
      (product) => Number(product.stock) <= 0
    ).length;

    const inventoryValue = inventoryProducts.reduce(
      (sum, product) =>
        sum +
        Number(product.price || 0) *
          Number(product.stock || 0),
      0
    );

    // 11. Final response
    return res.status(200).json({
      success: true,
      message: "Reports fetched successfully",

      data: {
        summary: {
          totalRevenue,
          totalOrders: orders.length,
          productsSold,
          averageOrderValue,
          deliveredOrders,
          pendingOrders,
          processingOrders,
          cancelledOrders,
        },

        salesChart,
        topProducts,
        categories,

        inventory: {
          totalProducts,
          inStock,
          lowStock,
          outOfStock,
          inventoryValue,
        },
      },
    });
  } catch (error) {
    console.error("Report Controller Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch reports",
      error: error.message,
    });
  }
};
