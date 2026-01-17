// backend/server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const app = express();

// connect to MongoDB
connectDB();

// middlewares
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173', 'http://127.0.0.1:3000', 'http://127.0.0.1:5173'],
  credentials: true
}));
app.use(express.json());

// test route
app.get('/', (req, res) => {
  res.json({ message: 'Campus Transit API is running' });
});

// auth routes
app.use('/api/auth', require('./routes/authroutes'));

// domain routes (protected by auth middleware inside each router)
app.use('/api/drivers', require('./routes/driverRoutes'));
app.use('/api/buses', require('./routes/busRoutes'));
app.use('/api/routes', require('./routes/routeRoutes'));
app.use('/api/students', require('./routes/studentRoutes'));
app.use('/api/sos', require('./routes/sosRoutes'));
app.use('/api/complaints', require('./routes/complaintRoutes'));
app.use('/api/fee-payments', require('./routes/feePaymentRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
