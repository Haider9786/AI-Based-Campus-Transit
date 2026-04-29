// Mock data for development without database
const mockUsers = {
  students: [
    {
      _id: 'student001',
      code: 'STU001',
      name: 'Test Student',
      email: 'student1@campus.com',
      phone: '+1234567891',
      department: 'Computer Science',
      rollNo: '2024001',
      defaultRouteId: 'route001',
      status: 'active',
      password: 'student123' // Plain text for mock only
    }
  ],
  drivers: [
    {
      _id: 'driver001',
      code: 'DRV001',
      name: 'Test Driver',
      email: 'driver1@campus.com',
      phone: '+1234567892',
      licenseNo: 'DL123456',
      assignedBusId: 'bus001',
      status: 'active',
      password: 'driver123' // Plain text for mock only
    }
  ],
  admins: [
    {
      _id: 'admin001',
      email: 'admin@campus.com',
      name: 'Admin User',
      password: 'admin123',
      role: 'super_admin'
    }
  ]
};

const mockBuses = [
  { _id: 'bus001', code: 'BUS-101', numberPlate: 'ABC-123', model: 'Toyota Coaster', capacity: 30, status: 'active', mileageKm: 15000 },
  { _id: 'bus002', code: 'BUS-102', numberPlate: 'DEF-456', model: 'Hino AK8J', capacity: 40, status: 'active', mileageKm: 22000 }
];

const mockRoutes = [
  { _id: 'route001', code: 'R001', name: 'Main Campus Route', description: 'Engineering to Hostels', distanceKm: 5.5, isActive: true },
  { _id: 'route002', code: 'R002', name: 'City Campus Route', description: 'Downtown to Campus', distanceKm: 12.3, isActive: true }
];

// JWT mock generator (simple version for testing)
const generateMockToken = (user) => {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64');
  const payload = Buffer.from(JSON.stringify({ 
    id: user._id, 
    email: user.email, 
    role: user.rollNo ? 'student' : (user.licenseNo ? 'driver' : 'admin'),
    iat: Date.now(),
    exp: Date.now() + 86400000 // 24 hours
  })).toString('base64');
  return `${header}.${payload}.mock_signature`;
};

module.exports = {
  mockUsers,
  mockBuses,
  mockRoutes,
  generateMockToken
};
