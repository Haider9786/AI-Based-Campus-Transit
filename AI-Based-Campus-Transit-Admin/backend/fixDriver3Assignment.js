// Fix driver3 assignment effectiveFrom date
// Run: node fixDriver3Assignment.js

require('dotenv').config();
const mongoose = require('mongoose');
const RouteAssignment = require('./models/RouteAssignment');
const Route = require('./models/Route');
const Bus = require('./models/Bus');

async function fixDriver3Assignment() {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      console.error('❌ MONGO_URI not found in .env file');
      process.exit(1);
    }

    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB\n');

    // Update driver3 assignment effectiveFrom to today
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const result = await RouteAssignment.findOneAndUpdate(
      { driverId: '69ef28627feacdaef3944292' },
      { $set: { effectiveFrom: today } },
      { new: true }
    ).populate('routeId busId');

    if (result) {
      console.log('✅ Updated driver3 assignment:');
      console.log(`  Effective From: ${result.effectiveFrom}`);
      console.log(`  Route: ${result.routeId?.name}`);
      console.log(`  Bus: ${result.busId?.code}`);
    } else {
      console.log('⚠️  No assignment found for driver3');
    }

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

fixDriver3Assignment();
