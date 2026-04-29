// Create trip for Ubaid (driver8) for today
// Run: node createTripForUbaid.js

require('dotenv').config();
const mongoose = require('mongoose');
const Trip = require('./models/Trip');
const Route = require('./models/Route');
const Bus = require('./models/Bus');
const Driver = require('./models/Driver');

async function createTripForUbaid() {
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

    // Find Ubaid (driver8)
    const driver = await Driver.findOne({ email: 'driver8@campus.com' });
    if (!driver) {
      console.log('❌ Driver Ubaid not found');
      process.exit(1);
    }

    console.log('👤 Driver:', driver.name);

    // Find Jhelum Road route
    const route = await Route.findOne({ name: 'Jhelum Road' });
    if (!route) {
      console.log('❌ Jhelum Road route not found');
      process.exit(1);
    }

    console.log('🛣️  Route:', route.name, 'Distance:', route.distanceKm, 'km');

    // Find BUS-102
    const bus = await Bus.findOne({ code: 'BUS-102' });
    if (!bus) {
      console.log('❌ BUS-102 not found');
      process.exit(1);
    }

    console.log('🚌 Bus:', bus.code);

    // Check if trip already exists
    const existingTrip = await Trip.findOne({
      driverId: driver._id,
      routeId: route._id,
      busId: bus._id,
      serviceDate: { $gte: startOfDay, $lt: endOfDay }
    });

    if (existingTrip) {
      console.log('⚠️  Trip already exists for today, resetting to scheduled');
      await Trip.findByIdAndUpdate(existingTrip._id, {
        status: 'scheduled',
        startedAt: null,
        endedAt: null
      });
      console.log('✅ Trip reset to scheduled');
    } else {
      // Create morning trip
      await Trip.create({
        routeId: route._id,
        busId: bus._id,
        driverId: driver._id,
        serviceDate: startOfDay,
        shift: 'morning',
        status: 'scheduled'
      });
      console.log('✅ Created morning trip for Ubaid');
    }

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

createTripForUbaid();
