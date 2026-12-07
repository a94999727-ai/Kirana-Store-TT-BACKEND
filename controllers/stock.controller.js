
import Product from "../models/Product.model.js";
import History from "../models/History.model.js";

// Add stock
export const addStock = async (req, res) => {
  try {
    const { productId, quantity, reason } = req.body;

    if (!productId || !Number.isInteger(Number(quantity)) || Number(quantity) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid productId and positive quantity are required",
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const previousStock = Number(product.stock);
    const addedQuantity = Number(quantity);
    const newStock = previousStock + addedQuantity;

    product.stock = newStock;
    await product.save();

    await History.create({
      productId: product._id,
      productName: product.name,
      sku: product.sku || "",
      category: product.category || "",
      type: "Stock Added",
      quantity: addedQuantity,
      previousStock,
      newStock,
      reason: reason || "Stock added by admin",
      reference: `STOCK-${Date.now()}`,
      user: req.user?.name || "Admin",
    });

    return res.status(200).json({
      success: true,
      message: "Stock added successfully",
      product,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Adjust stock to a new quantity
export const adjustStock = async (req, res) => {
  try {
    const { productId, newStock, reason } = req.body;

    if (
      !productId ||
      newStock === undefined ||
      !Number.isInteger(Number(newStock)) ||
      Number(newStock) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid productId and non-negative newStock are required",
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const previousStock = Number(product.stock);
    const updatedStock = Number(newStock);
    const difference = Math.abs(updatedStock - previousStock);

    product.stock = updatedStock;
    await product.save();

    await History.create({
      productId: product._id,
      productName: product.name,
      sku: product.sku || "",
      category: product.category || "",
      type: "Stock Adjustment",
      quantity: difference,
      previousStock,
      newStock: updatedStock,
      reason: reason || "Manual stock adjustment",
      reference: `ADJ-${Date.now()}`,
      user: req.user?.name || "Admin",
    });

    return res.status(200).json({
      success: true,
      message: "Stock adjusted successfully",
      product,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get stock history
export const getStockHistory = async (req, res) => {
  try {
    const history = await History.find()
      .populate("productId", "name")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: history.length,
      history,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
