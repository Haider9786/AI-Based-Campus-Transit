// backend/config/initDatabase.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import all models
const Admin = require('../models/Admin');
const Student = require('../models/Student');
const Driver = require('../models/Driver');
const Bus = require('../models/Bus');
const Route = require('../models/Route');
const RouteStop = require('../models/RouteStop');
const RouteAssignment = require('../models/RouteAssignment');
const FeePlan = require('../models/FeePlan');
const SOSAlert = require('../models/SOSAlert');
const Complaint = require('../models/Complaint');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const Trip = require('../models/Trip');
const TripStop = require('../models/TripStop');
const Boarding = require('../models/Boarding');
const StudentQrCode = require('../models/StudentQrCode');
const Telemetry = require('../models/Telemetry');
const DriverAttendance = require('../models/DriverAttendance');
const PayrollRun = require('../models/PayrollRun');
const DriverPayout = require('../models/DriverPayout');
const FeePayment = require('../models/FeePayment');
const SOSAction = require('../models/SOSAction');
const ComplaintUpdate = require('../models/ComplaintUpdate');
const MaintenanceAction = require('../models/MaintenanceAction');
const AuditLog = require('../models/AuditLog');
const StudentAbsence = require('../models/StudentAbsence');

const initializeDatabase = async () => {
  try {
    console.log(' Initializing database...');

    // 1. Create Admin Users
    console.log(' Creating admin users...');
    const hashedPassword = await bcrypt.hash('admin123', 10);
    const admins = await Admin.create([
      {
        name: 'System Administrator',
        email: 'admin@campus.com',
        phone: '+1234567890',
        department: 'IT Department',
        role: 'admin',
        notificationPrefs: {
          sos: true,
          maintenance: true,
          complaints: true,
          feePayments: false,
          emailSummaries: true
        },
        passwordHash: hashedPassword
      },
      {
        name: 'Transport Manager',
        email: 'manager@campus.com',
        phone: '+1234567891',
        department: 'Transport Department',
        role: 'manager',
        notificationPrefs: {
          sos: true,
          maintenance: true,
          complaints: true,
          feePayments: true,
          emailSummaries: true
        },
        passwordHash: await bcrypt.hash('manager123', 10)
      }
    ]);

    // 2. Create Fee Plans
    console.log(' Creating fee plans...');
    const feePlans = await FeePlan.create([
      {
        name: 'Semester Transport Fee',
        semester: 'Fall 2024',
        amount: 5000,
        dueDate: new Date('2024-09-30'),
        lateFee: 500
      },
      {
        name: 'Semester Transport Fee',
        semester: 'Spring 2025',
        amount: 5500,
        dueDate: new Date('2025-02-28'),
        lateFee: 550
      }
    ]);

    // 3. Create Routes
    console.log(' Creating routes...');
    const routes = await Route.create([
      {
        code: 'R001',
        name: 'Balkassar Route',
        description: 'Route serving Balkassar and nearby pickup points',
        distanceKm: 15.5,
        isActive: true
      },
      {
        code: 'R002',
        name: 'Dhudial Route',
        description: 'Route serving Dhudial and nearby pickup points',
        distanceKm: 12.3,
        isActive: true
      },
      {
        code: 'R003',
        name: 'Mulhal Mughlan Route',
        description: 'Route serving Mulhal Mughlan and nearby pickup points',
        distanceKm: 18.7,
        isActive: true
      }
    ]);

    // 4. Create Route Stops
    console.log('Creating route stops...');
    const routeStops = await RouteStop.create([
      // Balkassar Route Stops
      { routeId: routes[0]._id, seq: 1, stopName: 'Balkassar', location: { type: 'Point', coordinates: [74.3587, 31.5204] }, plannedTime: '08:00' },
      { routeId: routes[0]._id, seq: 2, stopName: 'District Complex ', location: { type: 'Point', coordinates: [74.3590, 31.5210] }, plannedTime: '08:10' },
      { routeId: routes[0]._id, seq: 3, stopName: '15 Chowk', location: { type: 'Point', coordinates: [74.3595, 31.5215] }, plannedTime: '08:20' },
      
      // Dhudial Route Stops
      { routeId: routes[1]._id, seq: 2, stopName: 'Pindi Phattak', location: { type: 'Point', coordinates: [74.3575, 31.5235] }, plannedTime: '08:10' },
      { routeId: routes[1]._id, seq: 3, stopName: 'Behkri', location: { type: 'Point', coordinates: [74.3580, 31.5240] }, plannedTime: '08:20' },
      { routeId: routes[1]._id, seq: 1, stopName: 'Dhudial', location: { type: 'Point', coordinates: [74.3570, 31.5230] }, plannedTime: '08:00' },
      
      // Mulhal Mughlan Route Stops
      { routeId: routes[2]._id, seq: 2, stopName: 'Khewal main stop', location: { type: 'Point', coordinates: [74.3615, 31.5175] }, plannedTime: '08:10' },
      { routeId: routes[2]._id, seq: 3, stopName: 'Khanpur', location: { type: 'Point', coordinates: [74.3620, 31.5170] }, plannedTime: '08:20' },
      { routeId: routes[2]._id, seq: 1, stopName: 'Mulhal Mughlan', location: { type: 'Point', coordinates: [74.3610, 31.5180] }, plannedTime: '08:00' },
    ]);

    // 5. Create Buses
    console.log('Creating buses...');
    const buses = await Bus.create([
      {
        code: 'B001',
        numberPlate: 'ABC-1234',
        model: 'Toyota Coaster',
        capacity: 30,
        vin: '1HGBH41JXMN109186',
        purchaseDate: new Date('2022-01-15'),
        status: 'active',
        mileageKm: 45000,
        lastServiceAt: new Date('2024-06-01'),
        nextServiceDueAt: new Date('2024-09-01')
      },
      {
        code: 'B002',
        numberPlate: 'XYZ-5678',
        model: 'Hyundai County',
        capacity: 25,
        vin: '2HGCM82633A004352',
        purchaseDate: new Date('2022-03-20'),
        status: 'active',
        mileageKm: 38000,
        lastServiceAt: new Date('2024-06-15'),
        nextServiceDueAt: new Date('2024-09-15')
      },
      {
        code: 'B003',
        numberPlate: 'DEF-9012',
        model: 'Isuzu Elf',
        capacity: 35,
        vin: 'JH4KA8260MC000000',
        purchaseDate: new Date('2021-11-10'),
        status: 'maintenance',
        mileageKm: 52000,
        lastServiceAt: new Date('2024-05-01'),
        nextServiceDueAt: new Date('2024-08-01')
      }
    ]);

    // 6. Create Drivers
    console.log(' Creating drivers...');
    const drivers = await Driver.create([
      {
        code: 'D001',
        name: 'Ahmed Khan',
        phone: '+1234567892',
        email: 'ahmed.khan@campus.com',
        licenseNo: 'DL001234',
        licenseExpiry: new Date('2025-12-31'),
        shift: 'morning',
        status: 'active',
        hireDate: new Date('2022-01-01'),
        baseSalary: 25000
      },
      {
        code: 'D002',
        name: 'Muhammad Ali',
        phone: '+1234567893',
        email: 'muhammad.ali@campus.com',
        licenseNo: 'DL005678',
        licenseExpiry: new Date('2025-06-30'),
        shift: 'evening',
        status: 'active',
        hireDate: new Date('2022-03-15'),
        baseSalary: 24000
      },
      {
        code: 'D003',
        name: 'Hassan Ahmed',
        phone: '+1234567894',
        email: 'hassan.ahmed@campus.com',
        licenseNo: 'DL009012',
        licenseExpiry: new Date('2024-12-31'),
        shift: 'morning',
        status: 'inactive',
        hireDate: new Date('2023-01-10'),
        baseSalary: 23000
      }
    ]);

    // 7. Create Students
    console.log(' Creating students...');
    const students = await Student.create([
      {
        code: 'S001',
        rollNo: '2024001',
        name: 'Ali Hassan',
        department: 'Computer Science',
        phone: '+1234567895',
        email: 'ali.hassan@campus.com',
        status: 'active',
        defaultRouteId: routes[0]._id
      },
      {
        code: 'S002',
        rollNo: '2024002',
        name: 'Fatima Sheikh',
        department: 'Electrical Engineering',
        phone: '+1234567896',
        email: 'fatima.sheikh@campus.com',
        status: 'active',
        defaultRouteId: routes[1]._id
      },
      {
        code: 'S003',
        rollNo: '2024003',
        name: 'Omar Farooq',
        department: 'Business Administration',
        phone: '+1234567897',
        email: 'omar.farooq@campus.com',
        status: 'active',
        defaultRouteId: routes[2]._id
      },
      {
        code: 'S004',
        rollNo: '2024004',
        name: 'Ayesha Khan',
        department: 'Computer Science',
        phone: '+1234567898',
        email: 'ayesha.khan@campus.com',
        status: 'inactive',
        defaultRouteId: routes[0]._id
      },
      {
        code: 'S005',
        rollNo: '2024005',
        name: 'Bilal Ahmed',
        department: 'Mechanical Engineering',
        phone: '+1234567899',
        email: 'bilal.ahmed@campus.com',
        status: 'suspended',
        defaultRouteId: routes[1]._id
      }
    ]);

    // 8. Create Route Assignments
    console.log(' Creating route assignments...');
    const routeAssignments = await RouteAssignment.create([
      {
        routeId: routes[0]._id,
        busId: buses[0]._id,
        driverId: drivers[0]._id,
        effectiveFrom: new Date('2024-01-01'),
        isPrimary: true
      },
      {
        routeId: routes[1]._id,
        busId: buses[1]._id,
        driverId: drivers[1]._id,
        effectiveFrom: new Date('2024-01-01'),
        isPrimary: true
      },
      {
        routeId: routes[2]._id,
        busId: buses[2]._id,
        driverId: drivers[2]._id,
        effectiveFrom: new Date('2024-01-01'),
        isPrimary: true
      }
    ]);

    // 9. Create Student QR Codes
    console.log(' Creating student QR codes...');
    const studentQrCodes = await StudentQrCode.create([
      {
        studentId: students[0]._id,
        qrToken: 'QR_TOKEN_S001_ABC123',
        expiresAt: new Date('2025-01-01'),
        isActive: true
      },
      {
        studentId: students[1]._id,
        qrToken: 'QR_TOKEN_S002_DEF456',
        expiresAt: new Date('2025-01-01'),
        isActive: true
      },
      {
        studentId: students[2]._id,
        qrToken: 'QR_TOKEN_S003_GHI789',
        expiresAt: new Date('2025-01-01'),
        isActive: true
      }
    ]);

    // 10. Create Trips
    console.log(' Creating trips...');
    const today = new Date();
    const trips = await Trip.create([
      {
        routeId: routes[0]._id,
        busId: buses[0]._id,
        driverId: drivers[0]._id,
        serviceDate: today,
        shift: 'morning',
        status: 'completed',
        startedAt: new Date(today.setHours(8, 0, 0)),
        endedAt: new Date(today.setHours(9, 30, 0)),
        onTimePct: 95
      },
      {
        routeId: routes[1]._id,
        busId: buses[1]._id,
        driverId: drivers[1]._id,
        serviceDate: today,
        shift: 'evening',
        status: 'ongoing',
        startedAt: new Date(today.setHours(17, 0, 0)),
        onTimePct: 88
      },
      {
        routeId: routes[2]._id,
        busId: buses[2]._id,
        driverId: drivers[2]._id,
        serviceDate: today,
        shift: 'morning',
        status: 'scheduled'
      }
    ]);

    // 11. Create Trip Stops
    console.log(' Creating trip stops...');
    await TripStop.create([
      {
        tripId: trips[0]._id,
        routeStopId: routeStops[0]._id,
        actualTime: new Date(today.setHours(8, 2, 0)),
        status: 'on-time'
      },
      {
        tripId: trips[0]._id,
        routeStopId: routeStops[1]._id,
        actualTime: new Date(today.setHours(8, 7, 0)),
        status: 'on-time'
      },
      {
        tripId: trips[1]._id,
        routeStopId: routeStops[4]._id,
        actualTime: new Date(today.setHours(17, 3, 0)),
        status: 'delayed'
      }
    ]);

    // 12. Create Boarding Records
    console.log(' Creating boarding records...');
    await Boarding.create([
      {
        tripId: trips[0]._id,
        studentId: students[0]._id,
        routeStopId: routeStops[0]._id,
        busId: buses[0]._id,
        scannedAt: new Date(today.setHours(8, 2, 30)),
        result: 'success',
        qrToken: 'QR_TOKEN_S001_ABC123'
      },
      {
        tripId: trips[0]._id,
        studentId: students[1]._id,
        routeStopId: routeStops[1]._id,
        busId: buses[0]._id,
        scannedAt: new Date(today.setHours(8, 7, 15)),
        result: 'success',
        qrToken: 'QR_TOKEN_S002_DEF456'
      },
      {
        tripId: trips[1]._id,
        studentId: students[2]._id,
        routeStopId: routeStops[4]._id,
        busId: buses[1]._id,
        scannedAt: new Date(today.setHours(17, 3, 45)),
        result: 'expired',
        qrToken: 'QR_TOKEN_S003_GHI789'
      }
    ]);

    // 13. Create SOS Alerts
    console.log(' Creating SOS alerts...');
    const sosAlerts = await SOSAlert.create([
      {
        code: 'SOS001',
        studentId: students[0]._id,
        busId: buses[0]._id,
        location: { type: 'Point', coordinates: [74.3590, 31.5210] },
        addressText: 'Near Engineering Block',
        raisedAt: new Date(today.setHours(8, 30, 0)),
        status: 'resolved',
        priority: 'high',
        resolvedAt: new Date(today.setHours(8, 45, 0)),
        handledBy: admins[0]._id
      },
      {
        code: 'SOS002',
        studentId: students[1]._id,
        busId: buses[1]._id,
        location: { type: 'Point', coordinates: [74.3575, 31.5235] },
        addressText: 'Science Block Area',
        raisedAt: new Date(today.setHours(17, 30, 0)),
        status: 'pending',
        priority: 'medium'
      }
    ]);

    // 14. Create SOS Actions
    console.log(' Creating SOS actions...');
    await SOSAction.create([
      {
        sosId: sosAlerts[0]._id,
        action: 'Contacted security',
        actorType: 'admin',
        actorId: admins[0]._id
      },
      {
        sosId: sosAlerts[0]._id,
        action: 'Dispatched medical team',
        actorType: 'admin',
        actorId: admins[0]._id
      }
    ]);

    // 15. Create Complaints
    console.log(' Creating complaints...');
    const complaints = await Complaint.create([
      {
        code: 'C001',
        studentId: students[2]._id,
        busId: buses[1]._id,
        routeId: routes[1]._id,
        category: 'Service Quality',
        priority: 'medium',
        description: 'Bus was late by 15 minutes at the North Gate stop',
        status: 'resolved',
        submittedAt: new Date(today.setHours(18, 0, 0)),
        resolvedAt: new Date(today.setHours(20, 0, 0)),
        resolvedBy: admins[1]._id
      },
      {
        code: 'C002',
        studentId: students[0]._id,
        busId: buses[0]._id,
        routeId: routes[0]._id,
        category: 'Driver Behavior',
        priority: 'high',
        description: 'Driver was using phone while driving',
        status: 'in-progress',
        submittedAt: new Date(today.setHours(12, 0, 0))
      }
    ]);

    // 16. Create Complaint Updates
    console.log(' Creating complaint updates...');
    await ComplaintUpdate.create([
      {
        complaintId: complaints[0]._id,
        updatedBy: admins[1]._id,
        note: 'Spoke with driver about punctuality',
        status: 'in-progress'
      },
      {
        complaintId: complaints[0]._id,
        updatedBy: admins[1]._id,
        note: 'Issue resolved, driver will be more careful',
        status: 'resolved'
      }
    ]);

    // 17. Create Maintenance Requests
    console.log(' Creating maintenance requests...');
    const maintenanceRequests = await MaintenanceRequest.create([
      {
        busId: buses[2]._id,
        issue: 'Engine overheating problem',
        priority: 'high',
        reportedAt: new Date(today.setHours(10, 0, 0)),
        reportedBy: admins[0]._id,
        status: 'in-progress',
        predictedDueAt: new Date(today.setDate(today.getDate() + 3)),
        mileageKm: 52000
      },
      {
        busId: buses[0]._id,
        issue: 'Air conditioning not working',
        priority: 'medium',
        reportedAt: new Date(today.setHours(14, 0, 0)),
        reportedBy: admins[1]._id,
        status: 'open',
        predictedDueAt: new Date(today.setDate(today.getDate() + 7)),
        mileageKm: 45000
      }
    ]);

    // 18. Create Maintenance Actions
    console.log(' Creating maintenance actions...');
    await MaintenanceAction.create([
      {
        requestId: maintenanceRequests[0]._id,
        action: 'Coolant system inspection',
        cost: 5000,
        performedAt: new Date(today.setHours(11, 0, 0)),
        performedBy: 'Mechanic Ahmed',
        notes: 'Coolant level was low, topped up and checked for leaks'
      }
    ]);

    // 19. Create Fee Payments
    console.log(' Creating fee payments...');
    await FeePayment.create([
      {
        studentId: students[0]._id,
        feePlanId: feePlans[0]._id,
        receiptUrl: '/receipts/S001_Fall2024.pdf',
        amountPaid: 5000,
        submittedAt: new Date('2024-08-15'),
        verifiedAt: new Date('2024-08-16'),
        status: 'verified'
      },
      {
        studentId: students[1]._id,
        feePlanId: feePlans[0]._id,
        amountPaid: 5000,
        submittedAt: new Date('2024-08-20'),
        status: 'pending'
      },
      {
        studentId: students[2]._id,
        feePlanId: feePlans[0]._id,
        amountPaid: 4500,
        submittedAt: new Date('2024-08-10'),
        verifiedAt: new Date('2024-08-12'),
        status: 'rejected'
      }
    ]);

    // 20. Create Driver Attendance
    console.log(' Creating driver attendance...');
    await DriverAttendance.create([
      {
        driverId: drivers[0]._id,
        attendanceDate: today,
        status: 'present',
        checkInAt: new Date(today.setHours(7, 45, 0)),
        checkOutAt: new Date(today.setHours(17, 15, 0)),
        via: 'gps'
      },
      {
        driverId: drivers[1]._id,
        attendanceDate: today,
        status: 'present',
        checkInAt: new Date(today.setHours(16, 45, 0)),
        via: 'manual'
      },
      {
        driverId: drivers[2]._id,
        attendanceDate: today,
        status: 'leave'
      }
    ]);

    // 21. Create Payroll Run
    console.log(' Creating payroll run...');
    const payrollRun = await PayrollRun.create({
      month: 8,
      year: 2024,
      processedBy: admins[1]._id,
      processedAt: new Date(today.setDate(today.getDate() - 5))
    });

    // 22. Create Driver Payouts
    console.log(' Creating driver payouts...');
    await DriverPayout.create([
      {
        payrollRunId: payrollRun._id,
        driverId: drivers[0]._id,
        daysPresent: 22,
        ta: 3000,
        da: 2000,
        gross: 30000,
        status: 'paid',
        payslipUrl: '/payslips/D001_August2024.pdf'
      },
      {
        payrollRunId: payrollRun._id,
        driverId: drivers[1]._id,
        daysPresent: 20,
        ta: 2800,
        da: 1800,
        gross: 28600,
        status: 'processed'
      }
    ]);

    // 23. Create Telemetry Data
    console.log(' Creating telemetry data...');
    await Telemetry.create([
      {
        busId: buses[0]._id,
        recordedAt: new Date(today.setHours(8, 30, 0)),
        location: { type: 'Point', coordinates: [74.3590, 31.5210] },
        speedKph: 35,
        heading: 90,
        fuelLevelPct: 75,
        odometerKm: 45010
      },
      {
        busId: buses[1]._id,
        recordedAt: new Date(today.setHours(17, 30, 0)),
        location: { type: 'Point', coordinates: [74.3575, 31.5235] },
        speedKph: 40,
        heading: 180,
        fuelLevelPct: 68,
        odometerKm: 38015
      }
    ]);

    // 24. Create Audit Logs
    console.log(' Creating audit logs...');
    await AuditLog.create([
      {
        actorType: 'admin',
        actorId: admins[0]._id,
        action: 'CREATE_BUS',
        entity: 'Bus',
        entityId: buses[0]._id,
        meta: { busCode: 'B001', numberPlate: 'ABC-1234' }
      },
      {
        actorType: 'admin',
        actorId: admins[1]._id,
        action: 'RESOLVE_COMPLAINT',
        entity: 'Complaint',
        entityId: complaints[0]._id,
        meta: { complaintCode: 'C001' }
      },
      {
        actorType: 'student',
        actorId: students[2]._id,
        action: 'RAISE_SOS',
        entity: 'SOSAlert',
        entityId: sosAlerts[1]._id,
        meta: { sosCode: 'SOS002' }
      }
    ]);

    console.log(' Database initialization completed successfully!');
    console.log('\n Summary:');
    console.log(`- Admins: ${admins.length}`);
    console.log(`- Students: ${students.length}`);
    console.log(`- Drivers: ${drivers.length}`);
    console.log(`- Buses: ${buses.length}`);
    console.log(`- Routes: ${routes.length}`);
    console.log(`- Route Stops: ${routeStops.length}`);
    console.log(`- Trips: ${trips.length}`);
    console.log(`- SOS Alerts: ${sosAlerts.length}`);
    console.log(`- Complaints: ${complaints.length}`);
    console.log(`- Maintenance Requests: ${maintenanceRequests.length}`);
    console.log(`- Fee Payments: ${feePlans.length} plans created`);
    console.log('\n Default Login Credentials:');
    console.log('Admin: admin@campus.com / admin123');
    console.log('Manager: manager@campus.com / manager123');

  } catch (error) {
    console.error('Database initialization failed:', error);
    throw error;
  }
};

module.exports = initializeDatabase;
