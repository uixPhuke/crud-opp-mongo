// =============================================
// MONGODB QUERIES - BASIC TO ADVANCED
// =============================================

// Select database
db = db.getSiblingDB("practiceDB");

// =============================================
// 1. CREATE OPERATIONS
// =============================================

// Insert a single document
db.users.insertOne({
    name: "Ruhon",
    age: 24,
    city: "Guwahati",
    salary: 45000,
    active: true,
    skills: ["JavaScript", "MongoDB"]
});

// Insert multiple documents
db.users.insertMany([
    {
        name: "Aman",
        age: 22,
        city: "Delhi",
        salary: 35000,
        active: true
    },
    {
        name: "Priya",
        age: 26,
        city: "Mumbai",
        salary: 65000,
        active: true
    },
    {
        name: "Neha",
        age: 28,
        city: "Guwahati",
        salary: 55000,
        active: false
    },
    {
        name: "Arjun",
        age: 30,
        city: "Delhi",
        salary: 80000,
        active: true
    }
]);

// =============================================
// 2. READ OPERATIONS
// =============================================

// Find all documents
db.users.find();

// Find a single document
db.users.findOne();

// Find by name
db.users.find({ name: "Ruhon" });

// Find by ID
db.users.findOne({
    _id: ObjectId("507f1f77bcf86cd799439011")
});

// Find multiple matching documents
db.users.find({ city: "Delhi" });

// =============================================
// 3. COMPARISON OPERATORS
// =============================================

// Equal
db.users.find({ age: { $eq: 24 } });

// Not equal
db.users.find({ age: { $ne: 24 } });

// Greater than
db.users.find({ age: { $gt: 25 } });

// Greater than or equal
db.users.find({ age: { $gte: 25 } });

// Less than
db.users.find({ age: { $lt: 25 } });

// Less than or equal
db.users.find({ age: { $lte: 25 } });

// Between two values
db.users.find({
    age: { $gte: 20, $lte: 30 }
});

// Match values in an array
db.users.find({
    city: { $in: ["Delhi", "Mumbai"] }
});

// Exclude values in an array
db.users.find({
    city: { $nin: ["Delhi", "Mumbai"] }
});

// =============================================
// 4. LOGICAL OPERATORS
// =============================================

// AND
db.users.find({
    $and: [
        { age: { $gte: 24 } },
        { active: true }
    ]
});

// Implicit AND
db.users.find({
    city: "Guwahati",
    active: true
});

// OR
db.users.find({
    $or: [
        { city: "Delhi" },
        { salary: { $gt: 50000 } }
    ]
});

// NOT
db.users.find({
    age: { $not: { $gt: 25 } }
});

// NOR
db.users.find({
    $nor: [
        { city: "Delhi" },
        { active: false }
    ]
});

// =============================================
// 5. PROJECTION
// =============================================

// Return selected fields
db.users.find({}, {
    name: 1,
    age: 1,
    _id: 0
});

// Exclude salary
db.users.find({}, {
    salary: 0
});

// =============================================
// 6. SORTING
// =============================================

// Ascending order
db.users.find().sort({ age: 1 });

// Descending order
db.users.find().sort({ salary: -1 });

// Sort using multiple fields
db.users.find().sort({
    city: 1,
    salary: -1
});

// =============================================
// 7. LIMIT, SKIP AND PAGINATION
// =============================================

// First three documents
db.users.find().limit(3);

// Skip first two documents
db.users.find().skip(2);

// Top three highest salaries
db.users.find().sort({ salary: -1 }).limit(3);

// Pagination
const page = 2;
const limit = 10;

db.users.find()
    .sort({ _id: 1 })
    .skip((page - 1) * limit)
    .limit(limit);

// =============================================
// 8. COUNT AND DISTINCT
// =============================================

// Count all documents
db.users.countDocuments({});

// Count active users
db.users.countDocuments({ active: true });

// Get unique cities
db.users.distinct("city");

// =============================================
// 9. REGULAR EXPRESSIONS
// =============================================

// Name starts with A
db.users.find({
    name: /^A/i
});

// Name ends with n
db.users.find({
    name: /n$/i
});

// Name contains "ruh"
db.users.find({
    name: /ruh/i
});

// Case-insensitive exact match
db.users.find({
    name: { $regex: "^ruhon$", $options: "i" }
});

// =============================================
// 10. ELEMENT OPERATORS
// =============================================

// Check if a field exists
db.users.find({
    salary: { $exists: true }
});

// Check if a field does not exist
db.users.find({
    email: { $exists: false }
});

// Check field data type
db.users.find({
    age: { $type: "number" }
});

// =============================================
// 11. UPDATE OPERATIONS
// =============================================

// Update one document
db.users.updateOne(
    { name: "Ruhon" },
    { $set: { age: 25 } }
);

// Update multiple documents
db.users.updateMany(
    { city: "Delhi" },
    { $set: { active: true } }
);

// Increment salary
db.users.updateOne(
    { name: "Ruhon" },
    { $inc: { salary: 5000 } }
);

// Decrement salary
db.users.updateOne(
    { name: "Ruhon" },
    { $inc: { salary: -1000 } }
);

// Multiply salary
db.users.updateOne(
    { name: "Ruhon" },
    { $mul: { salary: 2 } }
);

// Remove a field
db.users.updateOne(
    { name: "Ruhon" },
    { $unset: { active: "" } }
);

// Rename a field
db.users.updateOne(
    { name: "Ruhon" },
    { $rename: { salary: "income" } }
);

// Restore the field name for later examples
db.users.updateOne(
    { name: "Ruhon" },
    { $rename: { income: "salary" } }
);

// Update using current date
db.users.updateOne(
    { name: "Ruhon" },
    { $currentDate: { updatedAt: true } }
);

// Find, update and return updated document
db.users.findOneAndUpdate(
    { name: "Ruhon" },
    { $set: { age: 26 } },
    { returnDocument: "after" }
);

// =============================================
// 12. UPSERT
// =============================================

// Update if found, otherwise insert
db.users.updateOne(
    { name: "Rahul" },
    {
        $set: {
            age: 25,
            city: "Bangalore",
            salary: 40000
        }
    },
    { upsert: true }
);

// =============================================
// 13. ARRAY OPERATIONS
// =============================================

// Add a value to an array
db.users.updateOne(
    { name: "Ruhon" },
    { $push: { skills: "React" } }
);

// Add multiple values
db.users.updateOne(
    { name: "Ruhon" },
    {
        $push: {
            skills: {
                $each: ["Node.js", "Express"]
            }
        }
    }
);

// Add value without duplication
db.users.updateOne(
    { name: "Ruhon" },
    { $addToSet: { skills: "MongoDB" } }
);

// Remove a specific value
db.users.updateOne(
    { name: "Ruhon" },
    { $pull: { skills: "React" } }
);

// Remove last array element
db.users.updateOne(
    { name: "Ruhon" },
    { $pop: { skills: 1 } }
);

// Find array containing a value
db.users.find({
    skills: "MongoDB"
});

// Find array containing all values
db.users.find({
    skills: {
        $all: ["JavaScript", "MongoDB"]
    }
});

// Find array by size
db.users.find({
    skills: { $size: 3 }
});

// =============================================
// 14. NESTED DOCUMENTS
// =============================================

db.users.updateOne(
    { name: "Ruhon" },
    {
        $set: {
            address: {
                city: "Guwahati",
                state: "Assam",
                pin: 781001
            }
        }
    }
);

// Find using dot notation
db.users.find({
    "address.state": "Assam"
});

// Update nested field
db.users.updateOne(
    { name: "Ruhon" },
    {
        $set: {
            "address.pin": 781005
        }
    }
);

// =============================================
// 15. AGGREGATION PIPELINE
// =============================================

// $match - Filter documents
db.users.aggregate([
    {
        $match: {
            salary: { $gt: 50000 }
        }
    }
]);

// $project - Select fields
db.users.aggregate([
    {
        $project: {
            _id: 0,
            name: 1,
            salary: 1
        }
    }
]);

// $group - Group by city
db.users.aggregate([
    {
        $group: {
            _id: "$city",
            totalUsers: { $sum: 1 }
        }
    }
]);

// Total salary
db.users.aggregate([
    {
        $group: {
            _id: null,
            totalSalary: { $sum: "$salary" }
        }
    }
]);

// Average salary
db.users.aggregate([
    {
        $group: {
            _id: null,
            averageSalary: { $avg: "$salary" }
        }
    }
]);

// Maximum and minimum salary
db.users.aggregate([
    {
        $group: {
            _id: null,
            maxSalary: { $max: "$salary" },
            minSalary: { $min: "$salary" }
        }
    }
]);

// Average salary by city
db.users.aggregate([
    {
        $group: {
            _id: "$city",
            averageSalary: { $avg: "$salary" }
        }
    },
    {
        $sort: { averageSalary: -1 }
    }
]);

// Multiple aggregation stages
db.users.aggregate([
    {
        $match: { active: true }
    },
    {
        $group: {
            _id: "$city",
            totalUsers: { $sum: 1 },
            averageSalary: { $avg: "$salary" }
        }
    },
    {
        $sort: { averageSalary: -1 }
    },
    {
        $limit: 3
    }
]);

// $unwind - Split array into documents
db.users.aggregate([
    {
        $unwind: "$skills"
    }
]);

// Count users for each skill
db.users.aggregate([
    {
        $unwind: "$skills"
    },
    {
        $group: {
            _id: "$skills",
            totalUsers: { $sum: 1 }
        }
    },
    {
        $sort: { totalUsers: -1 }
    }
]);

// $addFields - Create calculated field
db.users.aggregate([
    {
        $addFields: {
            annualSalary: {
                $multiply: ["$salary", 12]
            }
        }
    }
]);

// $cond - Conditional expression
db.users.aggregate([
    {
        $project: {
            name: 1,
            salary: 1,
            category: {
                $cond: {
                    if: { $gte: ["$salary", 50000] },
                    then: "High Salary",
                    else: "Standard Salary"
                }
            }
        }
    }
]);

// $count - Count matching documents
db.users.aggregate([
    {
        $match: { active: true }
    },
    {
        $count: "totalActiveUsers"
    }
]);

// =============================================
// 16. LOOKUP (JOIN)
// =============================================

// Create sample orders
const user = db.users.findOne({ name: "Ruhon" });

db.orders.insertMany([
    {
        userId: user._id,
        product: "Laptop",
        amount: 50000
    },
    {
        userId: user._id,
        product: "Keyboard",
        amount: 3000
    }
]);

// Join users and orders collections
db.users.aggregate([
    {
        $lookup: {
            from: "orders",
            localField: "_id",
            foreignField: "userId",
            as: "userOrders"
        }
    }
]);

// =============================================
// 17. INDEXING
// =============================================

// Create single-field index
db.users.createIndex({ name: 1 });

// Create compound index
db.users.createIndex({
    city: 1,
    salary: -1
});

// Create unique index
// Requires existing email values to be unique.
db.users.createIndex(
    { email: 1 },
    { unique: true, sparse: true }
);

// Create text index
db.users.createIndex({
    name: "text",
    city: "text"
});

// Text search
db.users.find({
    $text: { $search: "Guwahati" }
});

// Get all indexes
db.users.getIndexes();

// Remove an index
db.users.dropIndex("name_1");

// Analyze query performance
db.users.find({
    city: "Delhi"
}).explain("executionStats");

// =============================================
// 18. BULK WRITE
// =============================================

db.users.bulkWrite([
    {
        insertOne: {
            document: {
                name: "John",
                age: 25
            }
        }
    },
    {
        updateOne: {
            filter: { name: "Ruhon" },
            update: {
                $set: { verified: true }
            }
        }
    },
    {
        deleteOne: {
            filter: { name: "John" }
        }
    }
]);

// =============================================
// 19. DELETE OPERATIONS
// =============================================

// Delete a single document
db.users.deleteOne({
    name: "Rahul"
});

// Delete multiple matching documents
db.users.deleteMany({
    active: false
});

// Find and delete a document
db.users.findOneAndDelete({
    name: "Aman"
});

// Delete all documents (use carefully)
// db.users.deleteMany({});

// =============================================
// 20. DATABASE AND COLLECTION OPERATIONS
// =============================================

// List databases
db.adminCommand({ listDatabases: 1 });

// List collections
db.getCollectionNames();

// Create collection
db.createCollection("products");

// Rename collection
// db.products.renameCollection("items");

// Drop collection (destructive)
// db.products.drop();

// Drop current database (destructive)
// db.dropDatabase();
