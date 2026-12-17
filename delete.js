const { dbConnection } = require("./db");

async function main() {
  try {
    const db = await dbConnection();
      const collection = db.collection("users");
      const filter={name:"Jack0"}

    const deleteResult = await collection.deleteMany(filter);
    console.log(deleteResult.deletedCount);
  } catch (error) {
    console.log("Error occured performing task", error);
  }
}
main();
