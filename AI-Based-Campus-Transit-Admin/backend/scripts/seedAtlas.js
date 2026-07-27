// Seed MongoDB Atlas with sample data
// Run this manually: node seedAtlas.js

require('dotenv').config();
const { MongoClient, ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');

// Get URI from environment
const uri = process.env.MONGO_URI;

if (!uri) {
  console.error('❌ MONGO_URI not found in .env file');
  process.exit(1);
}

// Generate proper MongoDB ObjectIds
const adminId = new ObjectId();
const student1Id = new ObjectId();
const student2Id = new ObjectId();
const student3Id = new ObjectId();
const driver1Id = new ObjectId();
const driver2Id = new ObjectId();
const bus1Id = new ObjectId();
const bus2Id = new ObjectId();
const bus3Id = new ObjectId();
const route1Id = new ObjectId();
const route2Id = new ObjectId();
const stop1Id = new ObjectId();
const stop2Id = new ObjectId();
const stop3Id = new ObjectId();
const stop4Id = new ObjectId();
const stop5Id = new ObjectId();
const stop6Id = new ObjectId();
const stop7Id = new ObjectId();

// Sample data with proper MongoDB ObjectIds
const sampleData = {
  students: [
    {
      _id: student1Id,
      code: 'STU-001',
      name: 'Ahmed Khan',
      email: 'student1@campus.com',
      phone: '+923001234567',
      department: 'Computer Science',
      rollNo: '2024-CS-001',
      defaultRouteId: route1Id,
      pickupStop: stop1Id,
      dropoffStop: stop2Id,
      feeStatus: 'paid',
      status: 'active',
      passwordHash: bcrypt.hashSync('student123', 10),
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      _id: student2Id,
      code: 'STU-002',
      name: 'Fatima Ali',
      email: 'student2@campus.com',
      phone: '+923001234568',
      department: 'Electrical Engineering',
      rollNo: '2024-EE-002',
      defaultRouteId: route1Id,
      pickupStop: stop3Id,
      dropoffStop: stop4Id,
      feeStatus: 'pending',
      status: 'active',
      passwordHash: bcrypt.hashSync('student123', 10),
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      _id: student3Id,
      code: 'STU-003',
      name: 'Muhammad Ali',
      email: 'student3@campus.com',
      phone: '+923001234569',
      department: 'Business Administration',
      rollNo: '2024-BBA-003',
      defaultRouteId: route2Id,
      pickupStop: stop5Id,
      dropoffStop: stop6Id,
      feeStatus: 'paid',
      status: 'active',
      passwordHash: bcrypt.hashSync('student123', 10),
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ],
  drivers: [
    {
      _id: driver1Id,
      code: 'DRV-001',
      name: 'Ali Hassan',
      email: 'driver1@campus.com',
      phone: '+923009876543',
      licenseNo: 'LIC-2024-001',
      assignedBusId: bus1Id,
      shift: 'morning',
      status: 'active',
      passwordHash: bcrypt.hashSync('driver123', 10),
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      _id: driver2Id,
      code: 'DRV-002',
      name: 'Kamran Shah',
      email: 'driver2@campus.com',
      phone: '+923009876544',
      licenseNo: 'LIC-2024-002',
      assignedBusId: bus2Id,
      shift: 'evening',
      status: 'active',
      passwordHash: bcrypt.hashSync('driver123', 10),
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ],
  buses: [
    {
      _id: bus1Id,
      code: 'BUS-101',
      numberPlate: 'ABC-123',
      model: 'Toyota Coaster',
      capacity: 30,
      status: 'active',
      mileageKm: 15000,
      fuelLevel: 85,
      lastMaintenance: new Date('2024-01-15'),
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      _id: bus2Id,
      code: 'BUS-102',
      numberPlate: 'DEF-456',
      model: 'Hino AK8J',
      capacity: 40,
      status: 'active',
      mileageKm: 22000,
      fuelLevel: 60,
      lastMaintenance: new Date('2024-02-01'),
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      _id: bus3Id,
      code: 'BUS-103',
      numberPlate: 'GHI-789',
      model: 'Isuzu NQR',
      capacity: 25,
      status: 'maintenance',
      mileageKm: 35000,
      fuelLevel: 45,
      lastMaintenance: new Date('2024-03-10'),
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ],
  routes: [
    {
      _id: route1Id,
      code: 'R-001',
      name: 'Main Campus Loop',
      description: 'Engineering Block → Library → Hostels → Main Gate',
      distanceKm: 5.5,
      estimatedTime: 25,
      stops: [stop1Id, stop2Id, stop3Id, stop4Id],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      _id: route2Id,
      code: 'R-002',
      name: 'City Campus Express',
      description: 'City Campus → Main Campus → Student Center',
      distanceKm: 12.3,
      estimatedTime: 45,
      stops: [stop5Id, stop6Id, stop7Id],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ],
  stops: [
    { _id: stop1Id, name: 'Engineering Block', location: { lat: 31.5204, lng: 74.3587 }, routeId: route1Id, createdAt: new Date() },
    { _id: stop2Id, name: 'Central Library', location: { lat: 31.5210, lng: 74.3590 }, routeId: route1Id, createdAt: new Date() },
    { _id: stop3Id, name: 'Boys Hostel', location: { lat: 31.5195, lng: 74.3580 }, routeId: route1Id, createdAt: new Date() },
    { _id: stop4Id, name: 'Main Gate', location: { lat: 31.5220, lng: 74.3600 }, routeId: route1Id, createdAt: new Date() },
    { _id: stop5Id, name: 'City Campus', location: { lat: 31.5100, lng: 74.3400 }, routeId: route2Id, createdAt: new Date() },
    { _id: stop6Id, name: 'Student Center', location: { lat: 31.5215, lng: 74.3595 }, routeId: route2Id, createdAt: new Date() },
    { _id: stop7Id, name: 'Sports Complex', location: { lat: 31.5180, lng: 74.3570 }, routeId: route2Id, createdAt: new Date() }
  ],
  admins: [
    {
      _id: adminId,
      email: 'admin@campus.com',
      name: 'System Administrator',
      passwordHash: bcrypt.hashSync('admin123', 10),
      role: 'admin',
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ]
};

async function seedAtlas() {
  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    console.log('✅ Connected to MongoDB Atlas!');
    
    const db = client.db('campus_transit');
    
    // Clear existing data and insert new
    for (const [collectionName, documents] of Object.entries(sampleData)) {
      const collection = db.collection(collectionName);
      
      // Delete existing
      const deleteResult = await collection.deleteMany({});
      console.log(`🗑️  Cleared ${deleteResult.deletedCount} documents from ${collectionName}`);
      
      // Insert new
      if (documents.length > 0) {
        const insertResult = await collection.insertMany(documents);
        console.log(`✅ Inserted ${insertResult.insertedCount} documents into ${collectionName}`);
      }
    }
    
    console.log('\n🎉 Database seeded successfully!');
    console.log('\n📋 Test Credentials:');
    console.log('   Student: student1@campus.com / student123');
    console.log('   Driver:  driver1@campus.com / driver123');
    console.log('   Admin:   admin@campus.com / admin123');
    
  } catch (err) {
    console.error('❌ Error:', err.message);
    console.error('\n💡 Troubleshooting:');
    console.error('   1. Check if your IP is whitelisted in Atlas');
    console.error('   2. Verify the password in the connection string');
    console.error('   3. Make sure the cluster is running');
  } finally {
    await client.close();
    process.exit(0);
  }
}

seedAtlas();
