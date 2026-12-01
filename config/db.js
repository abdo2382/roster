// config/db.js - connects to MongoDB (Topic 7)
//
// With MONGO_URI in .env (for example MongoDB Atlas, or the settings on Render) we use that database.
// Without it, on your own computer, we start a small demo MongoDB and keep its data in "demo-data".
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

async function startDemoDatabase() {
  // Online (Render sets RENDER=true) the real database is required
  if (process.env.NODE_ENV === "production" || process.env.RENDER) {
    throw new Error("MONGO_URI is missing. Add it to the environment settings on Render.");
  }

  let MongoMemoryServer;
  try {
    ({ MongoMemoryServer } = require("mongodb-memory-server"));
  } catch (error) {
    throw new Error("MONGO_URI is missing. Add it to .env (or to the settings on Render).");
  }

  const dbPath = path.join(__dirname, "..", "demo-data");
  fs.mkdirSync(dbPath, { recursive: true });

  console.log("No MONGO_URI found: starting the demo database (the first time can take a few minutes)...");
  const server = await MongoMemoryServer.create({ instance: { dbPath, storageEngine: "wiredTiger" } });
  return server.getUri("roster");
}

async function connectDB() {
  const uri = process.env.MONGO_URI || (await startDemoDatabase());

  await mongoose.connect(uri);

  console.log(process.env.MONGO_URI ? "MongoDB connected successfully" : "Demo MongoDB connected (data in demo-data)");
}

module.exports = connectDB;
