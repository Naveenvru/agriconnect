const mongoose = require('mongoose');

const connectDB = async () => {
  const isProduction = process.env.NODE_ENV === 'production';
  const mongoUri = isProduction
    ? process.env.MONGO_URI_PROD || process.env.MONGO_URI || process.env.MONGO_URL
    : process.env.MONGO_URI || process.env.MONGO_URL;

  if (!mongoUri) {
    console.error(
      `❌ MongoDB connection error (${process.env.NODE_ENV || 'development'}): MONGO_URI environment variable is not defined.`
    );
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      dbName: process.env.MONGO_DB_NAME || 'agriconnect',
      serverSelectionTimeoutMS: 10000,
    });

    console.log(
      `✅ MongoDB connected (${isProduction ? 'production' : 'local/dev'}): ${conn.connection.host}/${conn.connection.name}`
    );

    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB runtime error:', err.message);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️ MongoDB disconnected');
    });

    return conn;
  } catch (err) {
    console.error('❌ Error connecting to MongoDB:', err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
