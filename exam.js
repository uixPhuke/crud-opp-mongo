
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Environment Configuration
const PORT = process.env.PORT || 5000;
const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb://127.0.0.1:27017/taskManager";

// MongoDB Database Connection
const connectDatabase = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exit(1);
  }
};

// Task Schema
const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200
    },
    description: {
      type: String,
      default: ""
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium"
    },
    status: {
      type: String,
      enum: ["pending", "in-progress", "completed"],
      default: "pending"
    },
    dueDate: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Database Model
const Task = mongoose.model("Task", taskSchema);

// Home Route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Task Management API is running"
  });
});

// Create a New Task
app.post("/api/tasks", async (req, res, next) => {
  try {
    const {
      title,
      description,
      priority,
      dueDate
    } = req.body;

    const task = await Task.create({
      title,
      description,
      priority,
      dueDate
    });

    res.status(201).json({
      success: true,
      message: "Task created successfully",
      data: task
    });
  } catch (error) {
    next(error);
  }
});

// Get All Tasks with Pagination and Filtering
app.get("/api/tasks", async (req, res, next) => {
  try {
    const page = Math.max(
      1, parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      100, Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const filter = {};

    if (typeof req.query.status === "string") {
      filter.status = req.query.status;
    }

    if (typeof req.query.priority === "string") {
      filter.priority = req.query.priority;
    }

    const tasks = await Task.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const total = await Task.countDocuments(filter);

    res.status(200).json({
      success: true,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      data: tasks
    });
  } catch (error) {
    next(error);
  }
});

// Dashboard Statistics
app.get("/api/dashboard", async (req, res, next) => {
  try {
    const [total, pending, inProgress, completed] =
      await Promise.all([
        Task.countDocuments(),
        Task.countDocuments({ status: "pending" }),
        Task.countDocuments({ status: "in-progress" }),
        Task.countDocuments({ status: "completed" })
      ]);

    res.json({
      success: true,
      statistics: {
        total,
        pending,
        inProgress,
        completed,
        completionRate: total
          ? ((completed / total) * 100).toFixed(2) + "%"
          : "0%"
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get Single Task
app.get("/api/tasks/:id", async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    res.json({
      success: true,
      data: task
    });
  } catch (error) {
    next(error);
  }
});

// Update Task
app.patch("/api/tasks/:id", async (req, res, next) => {
  try {
    const allowedFields = [
      "title",
      "description",
      "priority",
      "status",
      "dueDate"
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (Object.hasOwn(req.body, field)) {
        updates[field] = req.body[field];
      }
    });

    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      {
        new: true,
        runValidators: true
      }
    );

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    res.json({
      success: true,
      message: "Task updated successfully",
      data: task
    });
  } catch (error) {
    next(error);
  }
});

// Mark Task as Completed
app.patch(
  "/api/tasks/:id/complete",
  async (req, res, next) => {
    try {
      const task = await Task.findByIdAndUpdate(
        req.params.id,
        { status: "completed" },
        { new: true, runValidators: true }
      );

      if (!task) {
        return res.status(404).json({
          success: false,
          message: "Task not found"
        });
      }

      res.json({
        success: true,
        message: "Task completed successfully",
        data: task
      });
    } catch (error) {
      next(error);
    }
  }
);

// Delete Task
app.delete("/api/tasks/:id", async (req, res, next) => {
  try {
    const task = await Task.findByIdAndDelete(
      req.params.id
    );

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    res.json({
      success: true,
      message: "Task deleted successfully"
    });
  } catch (error) {
    next(error);
  }
});

// Handle Unknown Routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found"
  });
});

// Global Error Handling Middleware
app.use((error, req, res, next) => {
  console.error(error.message);

  const isClientError =
    error.name === "ValidationError" ||
    error.name === "CastError" ||
    error.status === 400;

  res.status(isClientError ? 400 : 500).json({
    success: false,
    message: isClientError
      ? "Invalid request data"
      : "Internal server error"
  });
});

// Start Backend Server
const startServer = async () => {
  await connectDatabase();

  app.listen(PORT, () => {
    console.log("================================");
    console.log("Task Management Backend");
    console.log(`Server: http://localhost:${PORT}`);
    console.log("Database: MongoDB");
    console.log("Status: Running");
    console.log("================================");
  });
};

startServer();
