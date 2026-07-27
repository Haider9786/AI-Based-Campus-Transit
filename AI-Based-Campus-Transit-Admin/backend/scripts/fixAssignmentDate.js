// Fix assignment effectiveFrom date to today
// Run: node fixAssignmentDate.js

require('dotenv').config();
const mongoose = require('mongoose');
const RouteAssignment = require('./models/RouteAssignment');

async function fixAssignmentDate() {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      console.error('❌ MONGO_URI not found in .env file');
      process.exit(1);
    }

    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB');

    // Update the most recent assignment to have effectiveFrom = today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const result = await RouteAssignment.updateOne(
      { _id: '69f0624cdc823fcbffc8b7b6' },
      { $set: { effectiveFrom: today } }
    );

    if (result.matchedCount > 0) {
      console.log('✅ Updated assignment effectiveFrom to today');
      console.log(`   Matched: ${result.matchedCount} document(s)`);
      console.log(`   Modified: ${result.modifiedCount} document(s)`);
      console.log(`   New effectiveFrom: ${today.toISOString()}`);
    } else {
      console.log('⚠️  No assignment found with that ID');
    }

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

fixAssignmentDate();
