const mongoose = require("mongoose");

async function connectDatabase() {
  console.log(process.env.MONGODB_URI);
  if (!process.env.MONGODB_URI)
    throw new Error("MONGODB_URI is not configured.");
  mongoose.set("strictQuery", true);
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    autoIndex: process.env.NODE_ENV !== "production",
  });
  console.info("MongoDB connected");
}

module.exports = connectDatabase;
