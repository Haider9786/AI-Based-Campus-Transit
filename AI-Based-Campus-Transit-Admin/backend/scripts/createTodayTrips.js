// Create today's trips for all drivers based on their assignments
// Run: node createTodayTrips.js

require('dotenv').config();
const mongoose = require('mongoose');
const RouteAssignment = require('./models/RouteAssignment');
const Trip = require('./models/Trip');
const Route = require('./models/Route');
const Bus = require('./models/Bus');
const Driver = require('./models/Driver');

async function createTodayTrips() {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      console.error('❌ MONGO_URI not found in .env file');
      process.exit(1);
    }

    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB\n');

    const today = new Date();
    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const endOfDay = new Date(today.setHours(23, 59, 59, 999));

    console.log(`📅 Creating trips for: ${startOfDay.toISOString().split('T')[0]}\n`);

    // Find all valid assignments for today
    const assignments = await RouteAssignment.find({
      effectiveFrom: { $lte: today },
      $or: [
        { effectiveTo: { $gte: today } },
        { effectiveTo: { $exists: false } }
      ]
    }).populate('routeId busId driverId');

    console.log(`📋 Found ${assignments.length} valid assignments for today\n`);

    let createdCount = 0;

    for (const assignment of assignments) {
      if (!assignment.routeId || !assignment.busId) {
        console.log(`⚠️  Skipping assignment ${assignment._id} - missing route or bus`);
        continue;
      }

      // Check if trip already exists for today
      const existingTrip = await Trip.findOne({
        routeId: assignment.routeId._id,
        busId: assignment.busId._id,
        driverId: assignment.driverId._id,
        serviceDate: { $gte: startOfDay, $lt: endOfDay }
      });

      if (existingTrip) {
        console.log(`ℹ️  Trip already exists for ${assignment.driverId.name} - ${assignment.routeId.name}`);
        continue;
      }

      // Create morning and evening trips
      for (const shift of ['morning', 'evening']) {
        await Trip.create({
          routeId: assignment.routeId._id,
          busId: assignment.busId._id,
          driverId: assignment.driverId._id,
          serviceDate: startOfDay,
          shift,
          status: 'scheduled'
        });
        createdCount++;
        console.log(`✅ Created ${shift} trip for ${assignment.driverId.name} - ${assignment.routeId.name}`);
      }
    }

    console.log(`\n✅ Created ${createdCount} trips for today`);

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

createTodayTrips();
