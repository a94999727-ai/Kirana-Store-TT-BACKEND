
import mongoose from "mongoose";

const historySchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    productName: {
      type: String,
      required: true,
      trim: true,
    },

    sku: {
      type: String,
      default: "",
    },

    category: {
      type: String,
      default: "",
    },

    type: {
      type: String,
      enum: ["Stock Added", "Stock Sold", "Stock Adjustment"],
      required: true,
    },

    quantity: {
      type: Number,
      required: true,
    },

    previousStock: {
      type: Number,
      required: true,
    },

    newStock: {
      type: Number,
      required: true,
    },

    reason: {
      type: String,
      default: "",
    },

    reference: {
      type: String,
      default: "",
    },

    user: {
      type: String,
      default: "Admin",
    },
  },
  { timestamps: true }
);

const History = mongoose.model("History", historySchema);

export default History;
