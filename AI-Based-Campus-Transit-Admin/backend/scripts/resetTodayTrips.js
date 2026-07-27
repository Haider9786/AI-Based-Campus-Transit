// Reset today's completed trips for testing
// Run: node resetTodayTrips.js

require('dotenv').config();
const mongoose = require('mongoose');
const Trip = require('./models/Trip');

async function resetTodayTrips() {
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

    console.log(`📅 Resetting trips for: ${startOfDay.toISOString().split('T')[0]}\n`);

    // Find today's completed trips
    const completedTrips = await Trip.find({
      serviceDate: { $gte: startOfDay, $lt: endOfDay },
      status: 'completed'
    });

    console.log(`📋 Found ${completedTrips.length} completed trips for today\n`);

    if (completedTrips.length === 0) {
      console.log('ℹ️  No completed trips to reset');
      process.exit(0);
    }

    // Reset them to 'scheduled' and clear timestamps
    for (const trip of completedTrips) {
      await Trip.findByIdAndUpdate(trip._id, {
        status: 'scheduled',
        startedAt: null,
        endedAt: null
      });
      console.log(`  ✅ Reset trip ${trip._id}`);
    }

    console.log(`\n✅ Reset ${completedTrips.length} trips to 'scheduled' status`);

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

resetTodayTrips();
