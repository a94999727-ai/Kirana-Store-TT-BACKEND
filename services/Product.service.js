
import Product from "../models/Product.model.js";

// ==========================
// Create Product
// ==========================
export const createProductService = async (data) => {
  return await Product.create(data);
};


// ==========================
// Get All Products
// ==========================
export const getAllProductsService = async (filter = {}) => {
  return await Product.find(filter).sort({ createdAt: -1 });
};


// ==========================
// Get Single Product
// ==========================
export const getSingleProductService = async (id) => {
  return await Product.findById(id);
};


// ==========================
// Update Product
// ==========================
export const updateProductService = async (id, data) => {
  return await Product.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  });
};


// ==========================
// Update Stock
// ==========================
export const updateStockService = async (id, stock) => {
  return await Product.findByIdAndUpdate(
    id,
    { stock },
    {
      new: true,
      runValidators: true,
    }
  );
};


// ==========================
// Delete Product
// ==========================
export const deleteProductService = async (id) => {
  return await Product.findByIdAndDelete(id);
};


// ==========================
// Search Products
// ==========================
export const searchProductsService = async (query) => {
  const regex = new RegExp(query, "i");

  return await Product.find({
    isActive: true,
    $or: [
      { name: regex },
      { brand: regex },
      { category: regex },
      { description: regex },
    ],
  })
    .sort({ createdAt: -1 })
    .limit(10);
};