// File-based database for development when MongoDB is unavailable
// This provides real CRUD operations with JSON file persistence

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

class FileDB {
  constructor(collectionName) {
    this.filePath = path.join(DATA_DIR, `${collectionName}.json`);
    this.data = this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        return JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
      }
    } catch (err) {
      console.error(`Error loading ${this.filePath}:`, err.message);
    }
    return [];
  }

  save() {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
      return true;
    } catch (err) {
      console.error(`Error saving ${this.filePath}:`, err.message);
      return false;
    }
  }

  // CRUD Operations
  find(query = {}) {
    if (Object.keys(query).length === 0) return this.data;
    
    return this.data.filter(item => {
      return Object.entries(query).every(([key, value]) => {
        if (typeof value === 'object' && value.$or) {
          return value.$or.some(cond => item[key] === cond);
        }
        return item[key] === value;
      });
    });
  }

  findOne(query = {}) {
    return this.find(query)[0] || null;
  }

  findById(id) {
    return this.findOne({ _id: id });
  }

  insertOne(doc) {
    const newDoc = {
      ...doc,
      _id: doc._id || `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    this.data.push(newDoc);
    this.save();
    return newDoc;
  }

  updateOne(query, update) {
    const index = this.data.findIndex(item => {
      return Object.entries(query).every(([key, value]) => item[key] === value);
    });
    
    if (index === -1) return { modifiedCount: 0 };
    
    if (update.$set) {
      this.data[index] = {
        ...this.data[index],
        ...update.$set,
        updatedAt: new Date().toISOString()
      };
    } else {
      this.data[index] = {
        ...this.data[index],
        ...update,
        updatedAt: new Date().toISOString()
      };
    }
    
    this.save();
    return { modifiedCount: 1, value: this.data[index] };
  }

  deleteOne(query) {
    const initialLength = this.data.length;
    this.data = this.data.filter(item => {
      return !Object.entries(query).every(([key, value]) => item[key] === value);
    });
    
    const deleted = initialLength > this.data.length;
    if (deleted) this.save();
    return { deletedCount: deleted ? 1 : 0 };
  }

  countDocuments(query = {}) {
    return this.find(query).length;
  }

  // Populate simulation
  populate(doc, field, collection) {
    if (!doc[field]) return doc;
    const related = collection.findById(doc[field]);
    return { ...doc, [field]: related || doc[field] };
  }
}

// Database collections
const db = {
  students: new FileDB('students'),
  drivers: new FileDB('drivers'),
  buses: new FileDB('buses'),
  routes: new FileDB('routes'),
  stops: new FileDB('stops'),
  trips: new FileDB('trips'),
  assignments: new FileDB('assignments'),
  boardings: new FileDB('boardings'),
  complaints: new FileDB('complaints'),
  sosAlerts: new FileDB('sosAlerts'),
  admins: new FileDB('admins'),
  telemetry: new FileDB('telemetry'),
  maintenance: new FileDB('maintenance'),
  fees: new FileDB('fees'),
  payroll: new FileDB('payroll'),
  auditLogs: new FileDB('auditLogs'),
  qrCodes: new FileDB('qrCodes'),
  absences: new FileDB('absences'),
};

// Initialize with sample data
const initializeFileDB = () => {
  const bcrypt = require('bcryptjs');
  
  // Check if already initialized
  if (db.students.find().length > 0) {
    console.log('📁 FileDB already initialized');
    return;
  }

  console.log('🌱 Initializing FileDB with sample data...');

  // Seed Students
  const students = [
    {
      _id: 'stu001',
      code: 'STU-001',
      name: 'Ahmed Khan',
      email: 'student1@campus.com',
      phone: '+923001234567',
      department: 'Computer Science',
      rollNo: '2024-CS-001',
      defaultRouteId: 'route001',
      pickupStop: 'stop001',
      dropoffStop: 'stop002',
      feeStatus: 'paid',
      status: 'active',
      passwordHash: bcrypt.hashSync('student123', 10)
    },
    {
      _id: 'stu002',
      code: 'STU-002',
      name: 'Fatima Ali',
      email: 'student2@campus.com',
      phone: '+923001234568',
      department: 'Electrical Engineering',
      rollNo: '2024-EE-002',
      defaultRouteId: 'route001',
      pickupStop: 'stop003',
      dropoffStop: 'stop004',
      feeStatus: 'pending',
      status: 'active',
      passwordHash: bcrypt.hashSync('student123', 10)
    },
    {
      _id: 'stu003',
      code: 'STU-003',
      name: 'Muhammad Ali',
      email: 'student3@campus.com',
      phone: '+923001234569',
      department: 'Business Administration',
      rollNo: '2024-BBA-003',
      defaultRouteId: 'route002',
      pickupStop: 'stop005',
      dropoffStop: 'stop006',
      feeStatus: 'paid',
      status: 'active',
      passwordHash: bcrypt.hashSync('student123', 10)
    }
  ];
  students.forEach(s => db.students.insertOne(s));

  // Seed Drivers
  const drivers = [
    {
      _id: 'drv001',
      code: 'DRV-001',
      name: 'Ali Hassan',
      email: 'driver1@campus.com',
      phone: '+923009876543',
      licenseNo: 'LIC-2024-001',
      assignedBusId: 'bus001',
      shift: 'morning',
      status: 'active',
      passwordHash: bcrypt.hashSync('driver123', 10)
    },
    {
      _id: 'drv002',
      code: 'DRV-002',
      name: 'Kamran Shah',
      email: 'driver2@campus.com',
      phone: '+923009876544',
      licenseNo: 'LIC-2024-002',
      assignedBusId: 'bus002',
      shift: 'evening',
      status: 'active',
      passwordHash: bcrypt.hashSync('driver123', 10)
    }
  ];
  drivers.forEach(d => db.drivers.insertOne(d));

  // Seed Buses
  const buses = [
    {
      _id: 'bus001',
      code: 'BUS-101',
      numberPlate: 'ABC-123',
      model: 'Toyota Coaster',
      capacity: 30,
      status: 'active',
      mileageKm: 15000,
      fuelLevel: 85,
      lastMaintenance: '2024-01-15'
    },
    {
      _id: 'bus002',
      code: 'BUS-102',
      numberPlate: 'DEF-456',
      model: 'Hino AK8J',
      capacity: 40,
      status: 'active',
      mileageKm: 22000,
      fuelLevel: 60,
      lastMaintenance: '2024-02-01'
    },
    {
      _id: 'bus003',
      code: 'BUS-103',
      numberPlate: 'GHI-789',
      model: 'Isuzu NQR',
      capacity: 25,
      status: 'maintenance',
      mileageKm: 35000,
      fuelLevel: 45,
      lastMaintenance: '2024-03-10'
    }
  ];
  buses.forEach(b => db.buses.insertOne(b));

  // Seed Routes
  const routes = [
    {
      _id: 'route001',
      code: 'R-001',
      name: 'Main Campus Loop',
      description: 'Engineering Block → Library → Hostels → Main Gate',
      distanceKm: 5.5,
      estimatedTime: 25,
      stops: ['stop001', 'stop002', 'stop003', 'stop004'],
      isActive: true
    },
    {
      _id: 'route002',
      code: 'R-002',
      name: 'City Campus Express',
      description: 'City Campus → Main Campus → Student Center',
      distanceKm: 12.3,
      estimatedTime: 45,
      stops: ['stop005', 'stop006', 'stop007'],
      isActive: true
    }
  ];
  routes.forEach(r => db.routes.insertOne(r));

  // Seed Stops
  const stops = [
    { _id: 'stop001', name: 'Engineering Block', location: { lat: 31.5204, lng: 74.3587 }, routeId: 'route001' },
    { _id: 'stop002', name: 'Central Library', location: { lat: 31.5210, lng: 74.3590 }, routeId: 'route001' },
    { _id: 'stop003', name: 'Boys Hostel', location: { lat: 31.5195, lng: 74.3580 }, routeId: 'route001' },
    { _id: 'stop004', name: 'Main Gate', location: { lat: 31.5220, lng: 74.3600 }, routeId: 'route001' },
    { _id: 'stop005', name: 'City Campus', location: { lat: 31.5100, lng: 74.3400 }, routeId: 'route002' },
    { _id: 'stop006', name: 'Student Center', location: { lat: 31.5215, lng: 74.3595 }, routeId: 'route002' },
    { _id: 'stop007', name: 'Sports Complex', location: { lat: 31.5180, lng: 74.3570 }, routeId: 'route002' }
  ];
  stops.forEach(s => db.stops.insertOne(s));

  // Seed Admin
  db.admins.insertOne({
    _id: 'adm001',
    email: 'admin@campus.com',
    name: 'System Administrator',
    passwordHash: bcrypt.hashSync('admin123', 10),
    role: 'super_admin',
    status: 'active'
  });

  // Seed Assignments
  db.assignments.insertOne({
    _id: 'asg001',
    driverId: 'drv001',
    busId: 'bus001',
    routeId: 'route001',
    shift: 'morning',
    effectiveFrom: new Date().toISOString(),
    isPrimary: true,
    isActive: true
  });

  db.assignments.insertOne({
    _id: 'asg002',
    driverId: 'drv002',
    busId: 'bus002',
    routeId: 'route002',
    shift: 'evening',
    effectiveFrom: new Date().toISOString(),
    isPrimary: true,
    isActive: true
  });

  console.log('✅ FileDB initialized with:');
  console.log(`   Students: ${db.students.countDocuments()}`);
  console.log(`   Drivers: ${db.drivers.countDocuments()}`);
  console.log(`   Buses: ${db.buses.countDocuments()}`);
  console.log(`   Routes: ${db.routes.countDocuments()}`);
  console.log(`   Stops: ${db.stops.countDocuments()}`);
};

module.exports = { db, FileDB, initializeFileDB };
