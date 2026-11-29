// config/db.js - connects the app to MongoDB (Topic 7: Databases)

const mongoose = require('mongoose');

async function connectDB() {
  let uri = process.env.MONGO_URI; // the database address, written in .env

  // No address in .env? Then start a small demo MongoDB on this computer,
  // so the project works without installing anything. Data is kept in /demo-data.
  if (!uri) {
    const fs = require('fs');
    const path = require('path');
    const { MongoMemoryServer } = require('mongodb-memory-server');

    const dataFolder = path.join(__dirname, '..', 'demo-data');
    fs.mkdirSync(dataFolder, { recursive: true });
    const demoServer = await MongoMemoryServer.create({
      instance: { dbPath: dataFolder, storageEngine: 'wiredTiger' },
    });
    uri = demoServer.getUri('student_management');
    console.log('Demo mode: no MONGO_URI found, using the demo database');
  }

  await mongoose.connect(uri);
  console.log('MongoDB connected');
}

module.exports = connectDB;
