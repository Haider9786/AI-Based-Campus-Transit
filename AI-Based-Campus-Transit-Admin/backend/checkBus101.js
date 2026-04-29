// Check BUS-101 mileage and service intervals
// Run: node checkBus101.js

require('dotenv').config();
const mongoose = require('mongoose');
const Bus = require('./models/Bus');

async function checkBus101() {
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
      console.log('🚌 BUS-101 Details:');
      console.log(`  ID: ${bus._id}`);
      console.log(`  Code: ${bus.code}`);
      console.log(`  Number Plate: ${bus.numberPlate}`);
      console.log(`  Model: ${bus.model}`);
      console.log(`  Status: ${bus.status}`);
      console.log(`  Mileage: ${bus.mileageKm || 0} km`);
      console.log(`  Mileage at Last Service: ${bus.mileageKmAtLastService || 0} km`);
      console.log(`  Fuel Level: ${bus.fuelLevelPct || 0}%`);
      console.log(`  Last Service: ${bus.lastServiceAt || 'N/A'}`);
      console.log(`  Next Service Due: ${bus.nextServiceDueAt || 'N/A'}`);
      console.log('\n🔧 Service Intervals:');
      console.log(`  Oil Change: ${bus.serviceIntervals?.oilChange || 0} km`);
      console.log(`  Brake Service: ${bus.serviceIntervals?.brakeService || 0} km`);
      console.log(`  Tire Change: ${bus.serviceIntervals?.tireChange || 0} km`);
      console.log(`  Engine Service: ${bus.serviceIntervals?.engineService || 0} km`);
      console.log('\n📅 Last Service Dates:');
      console.log(`  Oil Change: ${bus.lastServiceDates?.oilChange || 'N/A'}`);
      console.log(`  Brake Service: ${bus.lastServiceDates?.brakeService || 'N/A'}`);
      console.log(`  Tire Change: ${bus.lastServiceDates?.tireChange || 'N/A'}`);
      console.log(`  Engine Service: ${bus.lastServiceDates?.engineService || 'N/A'}`);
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

checkBus101();
