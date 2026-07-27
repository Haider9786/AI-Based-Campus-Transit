// Debug driver3 assignment issue
// Run: node debugDriver3Assignment.js

require('dotenv').config();
const mongoose = require('mongoose');
const RouteAssignment = require('./models/RouteAssignment');
const Driver = require('./models/Driver');
const Bus = require('./models/Bus');
const Route = require('./models/Route');

async function debugDriver3() {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      console.error('❌ MONGO_URI not found in .env file');
      process.exit(1);
    }

    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB\n');

    // Find all drivers
    const allDrivers = await Driver.find({});
    console.log('📋 All drivers in database:');
    allDrivers.forEach(d => {
      console.log(`  - ID: ${d._id}`);
      console.log(`    Name: ${d.name}`);
      console.log(`    Email: ${d.email}`);
    });

    // Find driver3
    const drivers = await Driver.find({ email: /driver3/i });
    console.log('\n📋 Drivers matching "driver3" by email:');
    drivers.forEach(d => {
      console.log(`  - ID: ${d._id}`);
      console.log(`    Name: ${d.name}`);
      console.log(`    Email: ${d.email}`);
    });

    if (drivers.length === 0) {
      console.log('\n⚠️  No driver3 found');
    } else {
      const driverId = drivers[0]._id;
      console.log(`\n🔍 Checking assignments for driver ID: ${driverId}`);

      const assignments = await RouteAssignment.find({ driverId })
        .populate('routeId busId');

      console.log(`\n📋 Found ${assignments.length} assignments for driver3:\n`);
      assignments.forEach(a => {
        console.log(`Assignment ID: ${a._id}`);
        console.log(`  Driver ID: ${a.driverId}`);
        console.log(`  Route: ${a.routeId?.name || 'null'} (ID: ${a.routeId?._id || 'null'})`);
        console.log(`  Bus: ${a.busId?.code || 'null'} (ID: ${a.busId?._id || 'null'})`);
        console.log(`  Effective From: ${a.effectiveFrom}`);
        console.log(`  Effective To: ${a.effectiveTo || 'null'}`);
        console.log(`  Is Primary: ${a.isPrimary}`);
        console.log('');
      });

      // Check if assignment is valid for today
      const today = new Date();
      console.log(`📅 Today's date: ${today.toISOString()}`);
      
      const validAssignment = await RouteAssignment.findOne({
        driverId,
        effectiveFrom: { $lte: today },
        $or: [
          { effectiveTo: { $gte: today } },
          { effectiveTo: { $exists: false } }
        ]
      }).populate('routeId busId');

      console.log(`\n✅ Valid assignment for today: ${validAssignment ? 'YES' : 'NO'}`);
      if (validAssignment) {
        console.log(`  Has busId: ${!!validAssignment.busId}`);
        console.log(`  Bus code: ${validAssignment.busId?.code || 'N/A'}`);
      }
    }

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

debugDriver3();
