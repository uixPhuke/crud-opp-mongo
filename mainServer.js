
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT || 5000;

const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb://127.0.0.1:27017/ecommerce";

// ==========================================
// DATABASE CONNECTION
// ==========================================

const connectDB = async () => {
  try {
    await mongoose.connect(MONGO_URI);

    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error("Connection failed:", error.message);
    process.exit(1);
  }
};

// ==========================================
// PRODUCT SCHEMA
// ==========================================

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200
    },

    description: {
      type: String,
      required: true
    },

    price: {
      type: Number,
      required: true,
      min: 0
    },

    category: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },

    brand: {
      type: String,
      required: true
    },

    stock: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isInteger
    },

    images: {
      type: [String],
      default: []
    },

    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },

  {
    timestamps: true
  }
);

// Database Indexes

productSchema.index({
  name: "text",
  description: "text"
});

productSchema.index({
  category: 1,
  price: 1
});

const Product = mongoose.model(
  "Product",
  productSchema
);

// ==========================================
// HOME ROUTE
// ==========================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    application: "Ecommerce Backend",
    database: "MongoDB",
    status: "Running"
  });
});

// ==========================================
// CREATE PRODUCT
// ==========================================

app.post("/api/products", async (req, res, next) => {
  try {
    const {
      name,
      description,
      price,
      category,
      brand,
      stock,
      images
    } = req.body;

    const product = await Product.create({
      name,
      description,
      price,
      category,
      brand,
      stock,
      images
    });

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: product
    });

  } catch (error) {
    next(error);
  }
});

// ==========================================
// GET PRODUCTS WITH SEARCH AND FILTERING
// ==========================================

app.get("/api/products", async (req, res, next) => {
  try {
    const {
      search,
      category,
      minPrice,
      maxPrice,
      sort
    } = req.query;

    const page = Math.max(
      1,
      parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const filter = {
      isActive: true
    };

    if (typeof search === "string" && search.trim()) {
      filter.$text = {
        $search: search
      };
    }

    if (typeof category === "string") {
      filter.category = category.toLowerCase();
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};

      if (minPrice !== undefined) {
        const value = Number(minPrice);

        if (!Number.isFinite(value) || value < 0) {
          return res.status(400).json({
            message: "Invalid minimum price"
          });
        }

        filter.price.$gte = value;
      }

      if (maxPrice !== undefined) {
        const value = Number(maxPrice);

        if (!Number.isFinite(value) || value < 0) {
          return res.status(400).json({
            message: "Invalid maximum price"
          });
        }

        filter.price.$lte = value;
      }
    }

    let sortOption = {
      createdAt: -1
    };

    if (sort === "price-low") {
      sortOption = { price: 1 };
    }

    if (sort === "price-high") {
      sortOption = { price: -1 };
    }

    if (sort === "rating") {
      sortOption = { rating: -1 };
    }

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort(sortOption)
        .skip((page - 1) * limit)
        .limit(limit),

      Product.countDocuments(filter)
    ]);

    res.json({
      success: true,
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      data: products
    });

  } catch (error) {
    next(error);
  }
});

// ==========================================
// INVENTORY STATISTICS
// ==========================================

app.get(
  "/api/inventory/statistics",
  async (req, res, next) => {
    try {
      const statistics = await Product.aggregate([
        {
          $match: {
            isActive: true
          }
        },

        {
          $group: {
            _id: "$category",

            totalProducts: {
              $sum: 1
            },

            totalStock: {
              $sum: "$stock"
            },

            averagePrice: {
              $avg: "$price"
            },

            inventoryValue: {
              $sum: {
                $multiply: [
                  "$price",
                  "$stock"
                ]
              }
            }
          }
        },

        {
          $sort: {
            totalProducts: -1
          }
        }
      ]);

      res.json({
        success: true,
        data: statistics
      });

    } catch (error) {
      next(error);
    }
  }
);

// ==========================================
// GET SINGLE PRODUCT
// ==========================================

app.get("/api/products/:id", async (req, res, next) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      isActive: true
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.json({
      success: true,
      data: product
    });

  } catch (error) {
    next(error);
  }
});

// ==========================================
// UPDATE PRODUCT
// ==========================================

app.patch("/api/products/:id", async (req, res, next) => {
  try {
    const allowedFields = [
      "name",
      "description",
      "price",
      "category",
      "brand",
      "images"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (Object.hasOwn(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    const product = await Product.findOneAndUpdate(
      {
        _id: req.params.id,
        isActive: true
      },

      {
        $set: updates
      },

      {
        new: true,
        runValidators: true
      }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.json({
      success: true,
      message: "Product updated successfully",
      data: product
    });

  } catch (error) {
    next(error);
  }
});

// ==========================================
// REDUCE PRODUCT STOCK
// ==========================================

app.patch(
  "/api/products/:id/stock",
  async (req, res, next) => {
    try {
      const { quantity } = req.body;

      if (!Number.isInteger(quantity) || quantity <= 0) {
        return res.status(400).json({
          success: false,
          message: "Quantity must be a positive integer"
        });
      }

      const product = await Product.findOneAndUpdate(
        {
          _id: req.params.id,
          isActive: true,
          stock: {
            $gte: quantity
          }
        },

        {
          $inc: {
            stock: -quantity
          }
        },

        {
          new: true
        }
      );

      if (!product) {
        return res.status(409).json({
          success: false,
          message: "Insufficient stock or unavailable product"
        });
      }

      res.json({
        success: true,
        message: "Inventory updated",
        remainingStock: product.stock
      });

    } catch (error) {
      next(error);
    }
  }
);

// ==========================================
// SOFT DELETE PRODUCT
// ==========================================

app.delete("/api/products/:id", async (req, res, next) => {
  try {
    const product = await Product.findOneAndUpdate(
      {
        _id: req.params.id,
        isActive: true
      },

      {
        $set: {
          isActive: false
        }
      },

      {
        new: true
      }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.json({
      success: true,
      message: "Product removed successfully"
    });

  } catch (error) {
    next(error);
  }
});

// ==========================================
// UNKNOWN ROUTE HANDLER
// ==========================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Endpoint not found"
  });
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((error, req, res, next) => {
  console.error(error.message);

  if (
    error.name === "ValidationError" ||
    error.name === "CastError" ||
    error.status === 400
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid request data"
    });
  }

  res.status(500).json({
    success: false,
    message: "Internal server error"
  });
});

// ==========================================
// SERVER INITIALIZATION
// ==========================================

const startServer = async () => {
  await connectDB();

  await Product.init();

  app.listen(PORT, () => {
    console.log("================================");
    console.log("ECOMMERCE BACKEND SERVER");
    console.log("================================");
    console.log(`Port: ${PORT}`);
    console.log(`URL: http://localhost:${PORT}`);
    console.log("Database: MongoDB");
    console.log("Status: Online");
    console.log("================================");
  });
};

startServer().catch((error) => {
  console.error("Startup failed:", error.message);
  process.exit(1);
});
