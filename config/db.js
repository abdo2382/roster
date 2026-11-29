// config/db.js
const mongoose = require("mongoose");

async function connectDB() {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error("MONGO_URI is missing. Please configure it in Render.");
  }

  await mongoose.connect(uri);

  console.log("MongoDB Atlas connected successfully");
}

module.exports = connectDB;
