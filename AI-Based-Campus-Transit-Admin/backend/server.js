// backend/server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const connectDB = require('./config/db');
const initializeDatabase = require('./config/initDatabase');

const app = express();
const server = http.createServer(app);

// Socket.io setup for real-time communication
const io = new Server(server, {
  cors: {
    origin: [
      'http://localhost:3000', 
      'http://localhost:5173', 
      'http://127.0.0.1:3000', 
      'http://127.0.0.1:5173',
      // Mobile app origins (add your app's IP/domain)
      '*'
    ],
    methods: ['GET', 'POST'],
    credentials: true
  },
  transports: ['polling', 'websocket'],
  allowEIO3: true,
  pingTimeout: 60000,
  pingInterval: 25000
});

// Make io accessible in routes
app.set('io', io);

// Socket.io connection handling with JWT authentication
io.use((socket, next) => {
  console.log('[Socket Auth] Headers:', JSON.stringify(socket.handshake.headers));
  console.log('[Socket Auth] Auth:', JSON.stringify(socket.handshake.auth));
  
  const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];
  
  console.log('[Socket Auth] Token found:', token ? 'yes' : 'no');
  
  if (!token) {
    return next(new Error('Authentication token required'));
  }
  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return next(new Error('Server misconfigured: JWT_SECRET missing'));
    }
    const decoded = jwt.verify(token, secret);
    // Normalize mobile tokens (may contain `userType` instead of `role`)
    if (decoded && !decoded.role && decoded.userType) {
      decoded.role = decoded.userType;
    }
    socket.user = decoded;
    console.log('[Socket Auth] User authenticated:', decoded.id);
    next();
  } catch (err) {
    console.error('[Socket Auth] Invalid token:', err.message);
    next(new Error('Invalid authentication token'));
  }
});

io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}, User: ${socket.user?.id || 'unknown'}, Role: ${socket.user?.role || 'none'}`);

  // Join specific rooms based on user type
  socket.on('join:admin', () => {
    console.log(`join:admin event received from ${socket.id}, user role: ${socket.user?.role}`);
    if (socket.user?.role === 'admin') {
      socket.join('admins');
      console.log(`Admin joined room 'admins': ${socket.id}`);
    } else {
      console.log(`Admin join rejected - user role is '${socket.user?.role}', expected 'admin'`);
    }
  });

  socket.on('join:driver', (driverId) => {
    if (socket.user?.role === 'driver' || socket.user?.role === 'admin') {
      socket.join(`driver:${driverId}`);
      socket.join('drivers');
      console.log(`Driver ${driverId} joined: ${socket.id}`);
    }
  });

  socket.on('join:student', (studentId) => {
    if (socket.user?.role === 'student' || socket.user?.role === 'admin') {
      socket.join(`student:${studentId}`);
      socket.join('students');
      console.log(`Student ${studentId} joined: ${socket.id}`);
    }
  });

  socket.on('join:bus', (busId) => {
    socket.join(`bus:${busId}`);
    console.log(`Tracking bus ${busId}: ${socket.id}`);
  });

  // Real-time location updates from driver app
  socket.on('location:update', (data) => {
    if (socket.user?.role === 'driver') {
      // Broadcast to admins and students tracking this bus
      io.to('admins').emit('bus:location', data);
      io.to(`bus:${data.busId}`).emit('bus:location', data);
    }
  });

  // SOS alert from mobile app (via socket)
  socket.on('sos:trigger', (data) => {
    console.log('SOS socket trigger received:', data);
    // Broadcast to all admins immediately
    const adminSockets = io.sockets.adapter.rooms.get('admins');
    console.log(`Broadcasting SOS to 'admins' room. Room size: ${adminSockets?.size || 0}`);
    io.to('admins').emit('sos:alert', data);
    console.log('SOS Alert emitted to admins');
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

// connect to database and initialize
const startServer = async () => {
  try {
    await connectDB();

    // Initialize database with sample data if needed
    if (String(process.env.RUN_DB_INIT || '').toLowerCase() === 'true') {
      await initializeDatabase();
    }
    
    // middlewares
    app.use(cors({
      origin: [
        'http://localhost:3000', 
        'http://localhost:5173', 
        'http://localhost:8081',
        'http://127.0.0.1:3000', 
        'http://127.0.0.1:5173',
        'http://127.0.0.1:8081',
        // Allow all for development
        '*'
      ],
      credentials: true
    }));
    app.use(express.json({ limit: '50mb' }));
    app.use(express.urlencoded({ limit: '50mb', extended: true }));

    // test route
    app.get('/', (req, res) => {
      res.json({ 
        message: 'Campus Transit API is running',
        version: '1.0.0',
        endpoints: {
          admin: '/api/auth/login',
          student: '/api/mobile/student/login',
          driver: '/api/mobile/driver/login'
        },
        realtime: 'Socket.io enabled on same port'
      });
    });

    // API health check
    app.get('/api/health', (req, res) => {
      res.json({ 
        status: 'ok', 
        timestamp: new Date().toISOString(),
        database: 'mongodb-atlas',
        features: {
          crud: true,
          authentication: true,
          realtime: true
        }
      });
    });

    // auth routes (Admin Dashboard)
    app.use('/api/auth', require('./routes/authroutes'));

    // Mobile app auth routes (Student & Driver)
    app.use('/api/mobile', require('./routes/mobileAuthRoutes'));

    // Mobile app functionality routes
    app.use('/api/mobile', require('./routes/mobileAppRoutes'));

    // domain routes (protected by auth middleware inside each router)
    app.use('/api/drivers', require('./routes/driverRoutes'));
    app.use('/api/buses', require('./routes/busRoutes'));
    app.use('/api/routes', require('./routes/routeRoutes'));
    app.use('/api/students', require('./routes/studentRoutes'));
    app.use('/api/sos', require('./routes/sosRoutes'));
    app.use('/api/complaints', require('./routes/complaintRoutes'));
    app.use('/api/fee-payments', require('./routes/feePaymentRoutes'));
    
    // Payment verification routes
    app.use('/api/payment-verification', require('./routes/paymentVerificationRoutes'));
    app.use('/api/telemetry', require('./routes/telemetryRoutes'));
    app.use('/api/boarding', require('./routes/boardingRoutes'));
    app.use('/api/maintenance', require('./routes/maintenanceRoutes'));
    app.use('/api/payroll', require('./routes/payrollRoutes'));
    app.use('/api/driver-attendance', require('./routes/driverAttendanceRoutes'));
    app.use('/api/dashboard', require('./routes/dashboardRoutes'));
    app.use('/api/admin', require('./routes/adminRoutes'));

    // Absence management routes
    app.use('/api/absences', require('./routes/absenceRoutes'));

    // QR logs routes
    app.use('/api/qr-logs', require('./routes/qrLogRoutes'));

    // Service log routes
    app.use('/api/service-logs', require('./routes/serviceLogRoutes'));

    // Analytics routes
    app.use('/api/analytics', require('./routes/analyticsRoutes'));

    // AI/ML API endpoints
    app.use('/api/ai', require('./routes/aiRoutes'));

    const PORT = process.env.PORT || 5000;
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`\n🚀 Server running on port ${PORT}`);
      console.log(`📡 Socket.io real-time enabled`);
      console.log(`\n📋 API Endpoints:`);
      console.log(`   Admin Dashboard: http://localhost:${PORT}/api/auth/login`);
      console.log(`   Student App:     http://localhost:${PORT}/api/mobile/student/login`);
      console.log(`   Driver App:      http://localhost:${PORT}/api/mobile/driver/login`);
      console.log(`   AI Services:     http://localhost:${PORT}/api/ai/*`);
      console.log(`   Health Check:    http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
