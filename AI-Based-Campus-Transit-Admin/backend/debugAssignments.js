// Debug route assignments
// Run: node debugAssignments.js

require('dotenv').config();
const mongoose = require('mongoose');
const RouteAssignment = require('./models/RouteAssignment');
const Driver = require('./models/Driver');
const Bus = require('./models/Bus');
const Route = require('./models/Route');

async function debugAssignments() {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      console.error('❌ MONGO_URI not found in .env file');
      process.exit(1);
    }

    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB\n');

    const today = new Date();
    console.log('📅 Today:', today.toISOString());
    console.log('📅 Today (start of day):', new Date(today.setHours(0, 0, 0, 0)).toISOString());
    console.log('📅 Today (end of day):', new Date(today.setHours(23, 59, 59, 999)).toISOString());
    console.log();

    // Get all assignments
    const allAssignments = await RouteAssignment.find({})
      .populate('routeId')
      .populate('busId')
      .populate('driverId')
      .sort({ createdAt: -1 });

    console.log(`📋 Total assignments in database: ${allAssignments.length}\n`);

    allAssignments.forEach((assignment, index) => {
      console.log(`--- Assignment ${index + 1} ---`);
      console.log('ID:', assignment._id);
      console.log('Route:', assignment.routeId?.name || 'N/A', '(ID:', assignment.routeId?._id || 'N/A', ')');
      console.log('Bus:', assignment.busId?.code || 'N/A', '(ID:', assignment.busId?._id || 'N/A', ')');
      console.log('Driver:', assignment.driverId?.name || 'N/A', '(ID:', assignment.driverId?._id || 'N/A', ')');
      console.log('Effective From:', assignment.effectiveFrom);
      console.log('Effective To:', assignment.effectiveTo || 'No end date');
      console.log('Is Primary:', assignment.isPrimary);
      console.log('Created At:', assignment.createdAt);
      
      // Check if valid for today
      const effectiveFrom = new Date(assignment.effectiveFrom);
      const effectiveTo = assignment.effectiveTo ? new Date(assignment.effectiveTo) : null;
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayEnd = new Date();
      todayEnd.setHours(23, 59, 59, 999);
      
      const isValid = effectiveFrom <= todayEnd && (!effectiveTo || effectiveTo >= todayStart);
      console.log('Valid for today:', isValid ? '✅ YES' : '❌ NO');
      
      if (!isValid) {
        if (effectiveFrom > todayEnd) {
          console.log('  Reason: effectiveFrom is in the future');
        }
        if (effectiveTo && effectiveTo < todayStart) {
          console.log('  Reason: effectiveTo is in the past');
        }
      }
      console.log();
    });

    // Get all drivers
    const drivers = await Driver.find({});
    console.log(`\n👨‍✈️ Total drivers: ${drivers.length}`);
    drivers.forEach(driver => {
      console.log(`  - ${driver.name} (ID: ${driver._id})`);
    });

    // Get all buses
    const buses = await Bus.find({});
    console.log(`\n🚌 Total buses: ${buses.length}`);
    buses.forEach(bus => {
      console.log(`  - ${bus.code} (ID: ${bus._id}, Status: ${bus.status})`);
    });

  } catch (err) {
    console.error('❌ Error:', err.message);
    console.error('Stack:', err.stack);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

debugAssignments();
