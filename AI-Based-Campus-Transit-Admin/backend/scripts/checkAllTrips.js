// Check all trips to see their status and dates
// Run: node checkAllTrips.js

require('dotenv').config();
const mongoose = require('mongoose');
const Trip = require('./models/Trip');

async function checkAllTrips() {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      console.error('❌ MONGO_URI not found in .env file');
      process.exit(1);
    }

    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB\n');

    const trips = await Trip.find({}).sort({ serviceDate: -1 });
    console.log(`📋 Found ${trips.length} trips in database\n`);

    trips.forEach(trip => {
      console.log(`Trip ID: ${trip._id}`);
      console.log(`  Service Date: ${trip.serviceDate}`);
      console.log(`  Status: ${trip.status}`);
      console.log(`  Shift: ${trip.shift}`);
      console.log(`  Route ID: ${trip.routeId}`);
      console.log(`  Bus ID: ${trip.busId}`);
      console.log(`  Driver ID: ${trip.driverId}`);
      console.log(`  Started At: ${trip.startedAt || 'N/A'}`);
      console.log(`  Ended At: ${trip.endedAt || 'N/A'}`);
      console.log('');
    });

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

checkAllTrips();
