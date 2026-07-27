// Check route distances
// Run: node checkRouteDistances.js

require('dotenv').config();
const mongoose = require('mongoose');
const Route = require('./models/Route');

async function checkRouteDistances() {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      console.error('❌ MONGO_URI not found in .env file');
      process.exit(1);
    }

    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB\n');

    const routes = await Route.find({});
    console.log(`📋 Found ${routes.length} routes\n`);

    routes.forEach(route => {
      console.log(`Route: ${route.name}`);
      console.log(`  ID: ${route._id}`);
      console.log(`  Distance: ${route.distanceKm || 'NOT SET'} km`);
      console.log('');
    });

    // Update Jhelum Road distance if not set
    const jhelumRoute = await Route.findOne({ name: 'Jhelum Road' });
    if (jhelumRoute && !jhelumRoute.distanceKm) {
      await Route.findByIdAndUpdate(jhelumRoute._id, { distanceKm: 28 });
      console.log('✅ Updated Jhelum Road distance to 28 km');
    }

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

checkRouteDistances();
