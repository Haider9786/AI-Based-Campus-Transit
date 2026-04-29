// backend/config/db.js
const mongoose = require('mongoose');
const dns = require('dns');

// Force IPv4 DNS resolution
dns.setDefaultResultOrder('ipv4first');

const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI;
    
    if (!uri) {
      throw new Error('MONGO_URI not set in environment variables');
    }

    console.log('🔄 Connecting to MongoDB Atlas...');
    console.log(`   URI: ${uri.replace(/:([^:@]+)@/, ':****@')}`); // Hide password

    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 30000,
      socketTimeoutMS: 45000,
      connectTimeoutMS: 30000,
      maxPoolSize: 10,
      retryWrites: true,
      w: 'majority'
    });

    console.log(`✅ MongoDB Atlas connected successfully!`);
    console.log(`   Host: ${conn.connection.host}`);
    console.log(`   Database: ${conn.connection.name}`);
    
    return { success: true, connection: conn };
  } catch (err) {
    console.error('❌ MongoDB Atlas connection failed:', err.message);
    console.error('\n🔍 Troubleshooting steps:');
    console.error('   1. Verify your IP is whitelisted in Atlas (Network Access)');
    console.error('   2. Check username/password in MONGO_URI');
    console.error('   3. Ensure cluster is running in Atlas dashboard');
    console.error('   4. Try connecting with MongoDB Compass first');
    console.error('\n💡 Connection string format should be:');
    console.error('   mongodb+srv://username:password@cluster.mongodb.net/database');
    throw err;
  }
};

module.exports = connectDB;
