// backend/server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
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
  }
});

// Make io accessible in routes
app.set('io', io);

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  // Join specific rooms based on user type
  socket.on('join:admin', () => {
    socket.join('admins');
    console.log(`Admin joined: ${socket.id}`);
  });

  socket.on('join:driver', (driverId) => {
    socket.join(`driver:${driverId}`);
    socket.join('drivers');
    console.log(`Driver ${driverId} joined: ${socket.id}`);
  });

  socket.on('join:student', (studentId) => {
    socket.join(`student:${studentId}`);
    socket.join('students');
    console.log(`Student ${studentId} joined: ${socket.id}`);
  });

  socket.on('join:bus', (busId) => {
    socket.join(`bus:${busId}`);
    console.log(`Tracking bus ${busId}: ${socket.id}`);
  });

  // Real-time location updates from driver app
  socket.on('location:update', (data) => {
    // Broadcast to admins and students tracking this bus
    io.to('admins').emit('bus:location', data);
    io.to(`bus:${data.busId}`).emit('bus:location', data);
  });

  // SOS alert from mobile app
  socket.on('sos:trigger', (data) => {
    // Broadcast to all admins immediately
    io.to('admins').emit('sos:alert', data);
    console.log('SOS Alert received:', data);
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

// connect to MongoDB and initialize database
const startServer = async () => {
  try {
    await connectDB();

    if (String(process.env.RUN_DB_INIT || '').toLowerCase() === 'true') {
      await initializeDatabase();
    }
    
    // middlewares
    app.use(cors({
      origin: [
        'http://localhost:3000', 
        'http://localhost:5173', 
        'http://127.0.0.1:3000', 
        'http://127.0.0.1:5173',
        // Allow mobile apps (configure in production)
        '*'
      ],
      credentials: true
    }));
    app.use(express.json());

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
        database: 'connected'
      });
    });

    // auth routes (Admin Dashboard)
    app.use('/api/auth', require('./routes/authroutes'));

    // Mobile app auth routes (Student & Driver)
    app.use('/api/mobile', require('./routes/mobileAuthRoutes'));

    // domain routes (protected by auth middleware inside each router)
    app.use('/api/drivers', require('./routes/driverRoutes'));
    app.use('/api/buses', require('./routes/busRoutes'));
    app.use('/api/routes', require('./routes/routeRoutes'));
    app.use('/api/students', require('./routes/studentRoutes'));
    app.use('/api/sos', require('./routes/sosRoutes'));
    app.use('/api/complaints', require('./routes/complaintRoutes'));
    app.use('/api/fee-payments', require('./routes/feePaymentRoutes'));
    app.use('/api/telemetry', require('./routes/telemetryRoutes'));
    app.use('/api/boarding', require('./routes/boardingRoutes'));
    app.use('/api/maintenance', require('./routes/maintenanceRoutes'));
    app.use('/api/payroll', require('./routes/payrollRoutes'));
    app.use('/api/dashboard', require('./routes/dashboardRoutes'));
    app.use('/api/admin', require('./routes/adminRoutes'));

    // AI/ML API endpoints
    app.use('/api/ai', require('./routes/aiRoutes'));

    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () => {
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
