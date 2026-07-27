// Seed database with map routes from livetracking.jsx
// Run: node seedRoutes.js

require('dotenv').config();
const mongoose = require('mongoose');
const Route = require('./models/Route');
const RouteStop = require('./models/RouteStop');

// Map route definitions from livetracking.jsx
const mapRoutes = [
  {
    id: 'pindi',
    code: 'R-PINDI',
    name: 'Pindi Road (GT Road / N-5)',
    description: 'Dhudial to University of Chakwal via GT Road/N-5',
    distanceKm: 25,
    color: '#3b82f6',
    stops: [
      { name: 'Dhudial', lat: 33.06551847183012, lng: 72.9675609186534 },
      { name: 'Mona stop', lat: 33.03983645800613, lng: 72.96231576329805 },
      { name: 'Chaknurang stop', lat: 33.00350147967575, lng: 72.92415215218695 },
      { name: 'Bhekhri stop', lat: 32.96501452168419, lng: 72.8735798837328 },
      { name: 'Ashraf town', lat: 32.9510494862938, lng: 72.86232209461679 },
      { name: 'Pindi phattak', lat: 32.9449428016363, lng: 72.85763396334849 },
      { name: 'University of Chakwal', lat: 32.935206, lng: 72.861213 },
    ]
  },
  {
    id: 'jehlum',
    code: 'R-JEHLUM',
    name: 'Jehlum Road',
    description: 'Mulhal Mughlan to University of Chakwal via Jehlum Road',
    distanceKm: 30,
    color: '#10b981',
    stops: [
      { name: 'Mulhal Mughlan', lat: 33.00165926217707, lng: 73.14866436474296 },
      { name: 'Saigolabad', lat: 32.89392289650583, lng: 72.9972797207 },
      { name: 'Khewal main stop', lat: 32.89541269522301, lng: 72.96189816370095 },
      { name: 'Chattal stop', lat: 32.892765746917625, lng: 72.92953072501766 },
      { name: 'Dab stop', lat: 32.90112856621046, lng: 72.88509455427055 },
      { name: 'Choa chowk stop', lat: 32.9102423231137, lng: 72.87354630957736 },
      { name: 'Tatral stop', lat: 32.91469064300204, lng: 72.86815322378885 },
      { name: 'University of Chakwal', lat: 32.935206, lng: 72.861213 },
    ]
  },
  {
    id: 'talagang',
    code: 'R-TALAGANG',
    name: 'Talagang Road',
    description: 'Balkassar to University of Chakwal via Talagang Road',
    distanceKm: 20,
    color: '#f59e0b',
    stops: [
      { name: 'Balkassar', lat: 32.94412434575892, lng: 72.64257436800507 },
      { name: 'Thoha bhadhur stop', lat: 32.93755341307508, lng: 72.70129063057341 },
      { name: 'Mureed stop', lat: 32.92420251935011, lng: 72.75980354615203 },
      { name: 'Complex stop', lat: 32.92797225384847, lng: 72.80728331862487 },
      { name: 'Odharwal stop', lat: 32.93136280920896, lng: 72.81759786720168 },
      { name: '15chowk stop', lat: 32.932557072341076, lng: 72.84861404345494 },
      { name: 'University of Chakwal', lat: 32.935206, lng: 72.861213 },
    ]
  }
];

async function seedRoutes() {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      console.error('❌ MONGO_URI not found in .env file');
      process.exit(1);
    }

    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB');

    // Clear existing routes and stops
    await Route.deleteMany({});
    await RouteStop.deleteMany({});
    console.log('🗑️  Cleared existing routes and stops');

    // Create routes and stops
    for (const routeData of mapRoutes) {
      const route = await Route.create({
        code: routeData.code,
        name: routeData.name,
        description: routeData.description,
        distanceKm: routeData.distanceKm,
        isActive: true
      });
      console.log(`✅ Created route: ${route.code} - ${route.name}`);

      // Create stops for this route
      for (let i = 0; i < routeData.stops.length; i++) {
        const stopData = routeData.stops[i];
        await RouteStop.create({
          routeId: route._id,
          seq: i + 1,
          stopName: stopData.name,
          location: {
            type: 'Point',
            coordinates: [stopData.lng, stopData.lat]
          }
        });
      }
      console.log(`   ✅ Added ${routeData.stops.length} stops`);
    }

    console.log('\n🎉 Routes seeded successfully!');
    console.log('📋 Summary:');
    console.log(`   - ${mapRoutes.length} routes created`);
    console.log(`   - ${mapRoutes.reduce((sum, r) => sum + r.stops.length, 0)} total stops`);

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

seedRoutes();
