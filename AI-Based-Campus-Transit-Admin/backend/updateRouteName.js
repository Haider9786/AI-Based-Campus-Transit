// Update Jhelum Road route name in database
// Run: node updateRouteName.js

require('dotenv').config();
const mongoose = require('mongoose');
const Route = require('./models/Route');

async function updateRouteName() {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      console.error('❌ MONGO_URI not found in .env file');
      process.exit(1);
    }

    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB');

    // Update the Jhelum Road route name
    const result = await Route.updateOne(
      { code: 'R-JHELUM' },
      { $set: { name: 'Jhelum Road' } }
    );

    if (result.matchedCount > 0) {
      console.log('✅ Updated Jhelum Road route name');
      console.log(`   Matched: ${result.matchedCount} document(s)`);
      console.log(`   Modified: ${result.modifiedCount} document(s)`);
    } else {
      console.log('⚠️  No route found with code R-JHELUM');
    }

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

updateRouteName();
