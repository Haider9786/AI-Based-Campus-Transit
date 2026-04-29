// Manual mileage increment for presentation testing
// Run: node manualIncrementMileage.js <busCode> <distance>
// Example: node manualIncrementMileage.js BUS-101 28

require('dotenv').config();
const mongoose = require('mongoose');
const Bus = require('./models/Bus');

async function manualIncrement() {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      console.error('❌ MONGO_URI not found in .env file');
      process.exit(1);
    }

    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB\n');

    const busCode = process.argv[2];
    const distance = parseInt(process.argv[3]);

    if (!busCode || !distance) {
      console.log('Usage: node manualIncrementMileage.js <busCode> <distance>');
      console.log('Example: node manualIncrementMileage.js BUS-101 28');
      process.exit(1);
    }

    const bus = await Bus.findOne({ code: busCode });
    if (!bus) {
      console.log(`❌ Bus ${busCode} not found`);
      process.exit(1);
    }

    const updated = await Bus.findByIdAndUpdate(
      bus._id,
      {
        $inc: {
          mileageKm: distance,
          'serviceIntervals.oilChange': distance,
          'serviceIntervals.brakeService': distance,
          'serviceIntervals.tireChange': distance,
          'serviceIntervals.engineService': distance,
          'monthlyMileage.mileage': distance,
          'monthlyMileage.tripsCompleted': 1,
        },
        $set: {
          'monthlyMileage.year': new Date().getFullYear(),
          'monthlyMileage.month': new Date().getMonth(),
        }
      },
      { new: true }
    );

    console.log(`✅ Updated ${busCode}:`);
    console.log(`   Mileage: ${updated.mileageKm} km`);
    console.log(`   Oil Change: ${updated.serviceIntervals.oilChange} km`);
    console.log(`   Brake Service: ${updated.serviceIntervals.brakeService} km`);
    console.log(`   Tire Change: ${updated.serviceIntervals.tireChange} km`);
    console.log(`   Engine Service: ${updated.serviceIntervals.engineService} km`);
    console.log(`   Monthly Mileage: ${updated.monthlyMileage.mileage} km`);
    console.log(`   Monthly Trips: ${updated.monthlyMileage.tripsCompleted}`);

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

manualIncrement();
