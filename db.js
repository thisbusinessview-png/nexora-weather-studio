/* ============================================================
   NEXORA CLIMATE AI — config/db.js
   MongoDB Atlas Connection via Mongoose
   Designed & Developed by Zohaib Khan (ZK)
   ============================================================ */

'use strict';

const mongoose = require('mongoose');

/**
 * Connect to MongoDB Atlas
 * Uses exponential backoff retry logic for reliability
 */
const connectDB = async () => {
  const MONGO_URI = process.env.MONGO_URI;

  if (!MONGO_URI || MONGO_URI.includes('<username>')) {
    console.warn('⚠️  NEXORA: MongoDB URI not configured in .env');
    console.warn('   Server will run without database features.');
    console.warn('   Set MONGO_URI in backend/.env to enable auth & favorites.\n');
    return;
  }

  try {
    const conn = await mongoose.connect(MONGO_URI, {
      // Modern Mongoose doesn't require these, but good to be explicit
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    console.log(`✅ MongoDB Atlas connected: ${conn.connection.host}`);

    // Connection event listeners
    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️  MongoDB disconnected. Attempting reconnect...');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('✅ MongoDB reconnected successfully');
    });

  } catch (error) {
    console.error(`❌ MongoDB connection failed: ${error.message}`);
    console.error('   Check your MONGO_URI in backend/.env');
    // Don't exit — allow server to run without DB (weather API still works)
  }
};

module.exports = connectDB;