// Initialize service intervals for existing buses
// Run: node initBusServiceIntervals.js

require('dotenv').config();
const mongoose = require('mongoose');
const Bus = require('./models/Bus');

async function initBusServiceIntervals() {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      console.error('❌ MONGO_URI not found in .env file');
      process.exit(1);
    }

    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB\n');

    const buses = await Bus.find({});
    console.log(`📋 Found ${buses.length} buses\n`);

    for (const bus of buses) {
      console.log(`Processing ${bus.code}...`);
      
      const updateData: any = {};
      
      if (bus.mileageKm === undefined || bus.mileageKm === null) {
        updateData.mileageKm = 0;
      }
      
      if (!bus.serviceIntervals) {
        updateData.serviceIntervals = {
          oilChange: 0,
          brakeService: 0,
          tireChange: 0,
          engineService: 0,
        };
      }
      
      if (!bus.lastServiceDates) {
        updateData.lastServiceDates = {
          oilChange: null,
          brakeService: null,
          tireChange: null,
          engineService: null,
        };
      }

      if (Object.keys(updateData).length > 0) {
        await Bus.findByIdAndUpdate(bus._id, { $set: updateData });
        console.log(`  ✅ Updated ${bus.code}`);
      } else {
        console.log(`  ℹ️  ${bus.code} already has all fields`);
      }
    }

    console.log('\n✅ All buses updated');

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

initBusServiceIntervals();
