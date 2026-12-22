
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT || 5000;

const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb://127.0.0.1:27017/employeeManagement";

// ============================================
// DATABASE CONNECTION
// ============================================

async function connectDatabase() {
  await mongoose.connect(MONGO_URI);
  console.log("MongoDB connected successfully");
}

// ============================================
// DEPARTMENT SCHEMA
// ============================================

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    description: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

const Department = mongoose.model(
  "Department",
  departmentSchema
);

// ============================================
// EMPLOYEE SCHEMA
// ============================================

const employeeSchema = new mongoose.Schema(
  {
    employeeId: {
      type: String,
      required: true,
      unique: true
    },

    fullName: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: true
    },

    designation: {
      type: String,
      required: true
    },

    salary: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger
    },

    joiningDate: {
      type: Date,
      default: Date.now
    },

    status: {
      type: String,
      enum: ["active", "inactive", "on-leave"],
      default: "active"
    }
  },

  { timestamps: true }
);

employeeSchema.index({
  fullName: "text",
  designation: "text"
});

employeeSchema.index({
  department: 1,
  status: 1
});

const Employee = mongoose.model(
  "Employee",
  employeeSchema
);

// ============================================
// ATTENDANCE SCHEMA
// ============================================

const attendanceSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true
    },

    date: {
      type: String,
      required: true
    },

    checkIn: {
      type: Date,
      required: true
    },

    checkOut: {
      type: Date,
      default: null
    },

    workingHours: {
      type: Number,
      default: 0
    }
  },

  { timestamps: true }
);

attendanceSchema.index(
  { employee: 1, date: 1 },
  { unique: true }
);

const Attendance = mongoose.model(
  "Attendance",
  attendanceSchema
);

// ============================================
// HELPER FUNCTIONS
// ============================================

function getCurrentDate() {
  return new Date().toISOString().slice(0, 10);
}

function isValidId(id) {
  return mongoose.isObjectIdOrHexString(id);
}

// ============================================
// SERVER HEALTH CHECK
// ============================================

app.get("/", (req, res) => {
  res.json({
    application: "Employee Management System",
    database: "MongoDB",
    status: mongoose.connection.readyState === 1
      ? "connected"
      : "disconnected"
  });
});

// ============================================
// CREATE DEPARTMENT
// ============================================

app.post("/api/departments", async (req, res, next) => {
  try {
    const { name, description } = req.body;

    const department = await Department.create({
      name,
      description
    });

    res.status(201).json({
      success: true,
      data: department
    });

  } catch (error) {
    next(error);
  }
});

// ============================================
// GET DEPARTMENTS
// ============================================

app.get("/api/departments", async (req, res, next) => {
  try {
    const departments = await Department.find()
      .sort({ name: 1 });

    res.json({
      success: true,
      data: departments
    });

  } catch (error) {
    next(error);
  }
});

// ============================================
// REGISTER EMPLOYEE
// ============================================

app.post("/api/employees", async (req, res, next) => {
  try {
    const {
      employeeId,
      fullName,
      email,
      department,
      designation,
      salary
    } = req.body;

    if (!isValidId(department)) {
      return res.status(400).json({
        message: "Invalid department ID"
      });
    }

    const departmentExists =
      await Department.exists({ _id: department });

    if (!departmentExists) {
      return res.status(404).json({
        message: "Department not found"
      });
    }

    const employee = await Employee.create({
      employeeId,
      fullName,
      email,
      department,
      designation,
      salary
    });

    res.status(201).json({
      success: true,
      message: "Employee registered successfully",
      data: employee
    });

  } catch (error) {
    next(error);
  }
});

// ============================================
// GET EMPLOYEES WITH PAGINATION AND SEARCH
// ============================================

app.get("/api/employees", async (req, res, next) => {
  try {
    const { search, department, status } = req.query;

    const page = Math.max(
      1,
      parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const filter = {};

    if (typeof search === "string" && search.trim()) {
      filter.$text = { $search: search };
    }

    if (department !== undefined) {
      if (!isValidId(department)) {
        return res.status(400).json({
          message: "Invalid department ID"
        });
      }

      filter.department = department;
    }

    if (typeof status === "string") {
      filter.status = status;
    }

    const [employees, total] = await Promise.all([
      Employee.find(filter)
        .populate("department", "name")
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit),

      Employee.countDocuments(filter)
    ]);

    res.json({
      success: true,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      data: employees
    });

  } catch (error) {
    next(error);
  }
});

// ============================================
// GET SINGLE EMPLOYEE
// ============================================

app.get("/api/employees/:id", async (req, res, next) => {
  try {
    const employee = await Employee.findById(
      req.params.id
    ).populate("department", "name");

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found"
      });
    }

    res.json({
      success: true,
      data: employee
    });

  } catch (error) {
    next(error);
  }
});

// ============================================
// UPDATE EMPLOYEE
// ============================================

app.patch("/api/employees/:id", async (req, res, next) => {
  try {
    const allowedFields = [
      "fullName",
      "email",
      "department",
      "designation",
      "salary",
      "status"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (Object.hasOwn(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (Object.hasOwn(updates, "department")) {
      if (!isValidId(updates.department)) {
        return res.status(400).json({
          message: "Invalid department ID"
        });
      }

      const exists = await Department.exists({
        _id: updates.department
      });

      if (!exists) {
        return res.status(404).json({
          message: "Department not found"
        });
      }
    }

    const employee = await Employee.findByIdAndUpdate(
      req.params.id,
      { $set: updates },

      {
        new: true,
        runValidators: true
      }
    );

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found"
      });
    }

    res.json({
      success: true,
      message: "Employee updated successfully",
      data: employee
    });

  } catch (error) {
    next(error);
  }
});

// ============================================
// EMPLOYEE CHECK-IN
// ============================================

app.post("/api/attendance/check-in", async (req, res, next) => {
  try {
    const { employeeId } = req.body;

    const employee = await Employee.findById(employeeId);

    if (!employee || employee.status !== "active") {
      return res.status(404).json({
        message: "Active employee not found"
      });
    }

    const attendance = await Attendance.create({
      employee: employee._id,
      date: getCurrentDate(),
      checkIn: new Date()
    });

    res.status(201).json({
      success: true,
      message: "Check-in successful",
      data: attendance
    });

  } catch (error) {
    next(error);
  }
});

// ============================================
// EMPLOYEE CHECK-OUT
// ============================================

app.post("/api/attendance/check-out", async (req, res, next) => {
  try {
    const { attendanceId } = req.body;
    const checkOut = new Date();

    const record = await Attendance.findOne({
      _id: attendanceId,
      checkOut: null
    });

    if (!record) {
      return res.status(404).json({
        message: "Open attendance record not found"
      });
    }

    const workingHours =
      (checkOut.getTime() - record.checkIn.getTime())
      / (1000 * 60 * 60);

    const attendance = await Attendance.findOneAndUpdate(
      {
        _id: attendanceId,
        checkOut: null
      },

      {
        $set: {
          checkOut,
          workingHours: Number(workingHours.toFixed(2))
        }
      },

      { new: true }
    );

    if (!attendance) {
      return res.status(409).json({
        message: "Attendance already closed"
      });
    }

    res.json({
      success: true,
      message: "Check-out successful",
      data: attendance
    });

  } catch (error) {
    next(error);
  }
});

// ============================================
// EMPLOYEE ATTENDANCE HISTORY
// ============================================

app.get(
  "/api/attendance/:employeeId",
  async (req, res, next) => {
    try {
      const records = await Attendance.find({
        employee: req.params.employeeId
      })
        .sort({ checkIn: -1 })
        .limit(100);

      res.json({
        success: true,
        data: records
      });

    } catch (error) {
      next(error);
    }
  }
);

// ============================================
// DEPARTMENT SALARY ANALYTICS
// ============================================

app.get("/api/analytics/salary", async (req, res, next) => {
  try {
    const analytics = await Employee.aggregate([
      {
        $match: {
          status: "active"
        }
      },

      {
        $group: {
          _id: "$department",

          totalEmployees: {
            $sum: 1
          },

          totalSalary: {
            $sum: "$salary"
          },

          averageSalary: {
            $avg: "$salary"
          },

          highestSalary: {
            $max: "$salary"
          },

          lowestSalary: {
            $min: "$salary"
          }
        }
      },

      {
        $lookup: {
          from: "departments",
          localField: "_id",
          foreignField: "_id",
          as: "department"
        }
      },

      {
        $unwind: "$department"
      },

      {
        $project: {
          _id: 0,
          department: "$department.name",
          totalEmployees: 1,
          totalSalary: 1,
          averageSalary: 1,
          highestSalary: 1,
          lowestSalary: 1
        }
      }
    ]);

    res.json({
      success: true,
      data: analytics
    });

  } catch (error) {
    next(error);
  }
});

// ============================================
// DEACTIVATE EMPLOYEE
// ============================================

app.delete("/api/employees/:id", async (req, res, next) => {
  try {
    const employee = await Employee.findByIdAndUpdate(
      req.params.id,
      { $set: { status: "inactive" } },
      { new: true }
    );

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found"
      });
    }

    res.json({
      success: true,
      message: "Employee deactivated successfully"
    });

  } catch (error) {
    next(error);
  }
});

// ============================================
// GLOBAL ERROR HANDLING
// ============================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found"
  });
});

app.use((error, req, res, next) => {
  console.error(error.message);

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Duplicate record detected"
    });
  }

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

// ============================================
// SERVER INITIALIZATION
// ============================================

async function startServer() {
  await connectDatabase();

  await Promise.all([
    Department.init(),
    Employee.init(),
    Attendance.init()
  ]);

  const server = app.listen(PORT, () => {
    console.log("================================");
    console.log("EMPLOYEE MANAGEMENT BACKEND");
    console.log(`URL: http://localhost:${PORT}`);
    console.log("Database: MongoDB");
    console.log("Status: Running");
    console.log("================================");
  });

  async function shutdown() {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  }

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

startServer().catch((error) => {
  console.error("Startup failed:", error.message);
  process.exit(1);
});
