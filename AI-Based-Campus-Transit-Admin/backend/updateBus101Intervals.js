// Manually update BUS-101 service intervals
// Run: node updateBus101Intervals.js

require('dotenv').config();
const mongoose = require('mongoose');
const Bus = require('./models/Bus');

async function updateBus101() {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      console.error('❌ MONGO_URI not found in .env file');
      process.exit(1);
    }

    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB\n');

    const bus = await Bus.findOne({ code: 'BUS-101' });
    
    if (bus) {
      console.log('🚌 Current BUS-101 data:');
      console.log(`  Mileage: ${bus.mileageKm}`);
      console.log(`  Service Intervals:`, bus.serviceIntervals);
      
      // Update with service intervals based on current mileage
      const result = await Bus.findByIdAndUpdate(
        bus._id,
        {
          $set: {
            serviceIntervals: {
              oilChange: bus.mileageKm || 0,
              brakeService: bus.mileageKm || 0,
              tireChange: bus.mileageKm || 0,
              engineService: bus.mileageKm || 0,
            },
            lastServiceDates: {
              oilChange: null,
              brakeService: null,
              tireChange: null,
              engineService: null,
            }
          }
        },
        { new: true }
      );

      console.log('\n✅ Updated BUS-101:');
      console.log(`  Service Intervals:`, result.serviceIntervals);
    } else {
      console.log('⚠️  BUS-101 not found');
    }

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

updateBus101();
