// Update route distances for predictive maintenance
// Run: node updateRouteDistances.js

require('dotenv').config();
const mongoose = require('mongoose');
const Route = require('./models/Route');

async function updateRouteDistances() {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      console.error('❌ MONGO_URI not found in .env file');
      process.exit(1);
    }

    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB\n');

    // Route distance mapping
    const routeDistances = {
      'Jhelum Road': 28,
      'Talagang / Sohawa Road': 17,
      'Pindi Road (GT Road / N-5)': 19,
    };

    for (const [routeName, distance] of Object.entries(routeDistances)) {
      const result = await Route.updateOne(
        { name: routeName },
        { $set: { distanceKm: distance } }
      );

      if (result.matchedCount > 0) {
        console.log(`✅ Updated ${routeName} distance to ${distance}km`);
        console.log(`   Matched: ${result.matchedCount} document(s)`);
        console.log(`   Modified: ${result.modifiedCount} document(s)`);
      } else {
        console.log(`⚠️  No route found with name: ${routeName}`);
      }
    }

    // List all routes
    const allRoutes = await Route.find({});
    console.log('\n📋 All routes in database:');
    allRoutes.forEach(route => {
      console.log(`  - ${route.name} (${route.code}): ${route.distanceKm || 'N/A'} km`);
    });

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

updateRouteDistances();
