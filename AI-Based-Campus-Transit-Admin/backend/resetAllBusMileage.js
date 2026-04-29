// Reset all bus mileage to 0
// Run: node resetAllBusMileage.js

require('dotenv').config();
const mongoose = require('mongoose');
const Bus = require('./models/Bus');

async function resetAllBusMileage() {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      console.error('❌ MONGO_URI not found in .env file');
      process.exit(1);
    }

    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB\n');

    const result = await Bus.updateMany(
      {},
      {
        $set: {
          mileageKm: 0,
          mileageKmAtLastService: 0,
          serviceIntervals: {
            oilChange: 0,
            brakeService: 0,
            tireChange: 0,
            engineService: 0,
          }
        }
      }
    );

    console.log(`✅ Reset ${result.modifiedCount} buses to 0 mileage`);

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

resetAllBusMileage();
