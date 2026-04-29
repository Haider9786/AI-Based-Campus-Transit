# Mobile App API Documentation
## AI-Based Campus Transit System

### Base URL
```
http://localhost:5000/api/mobile
```

### Authentication
All mobile API endpoints require JWT token in Authorization header:
```
Authorization: Bearer <token>
```

---

## Authentication Endpoints

### Student Registration (Signup)
```http
POST /api/mobile/student/register
```

**Request Body:**
```json
{
  "rollNo": "2024001",
  "email": "student@campus.com",
  "phone": "+1234567895",
  "department": "Computer Science",
  "confirmPassword": "student123"
}
```

**Response:**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "64f8a1b2c3d4e5f6a7b8c9d0",
    "code": "S001",
    "rollNo": "2024001",
    "name": "Ali Hassan",
    "email": "student@campus.com",
    "phone": "+1234567895",
    "department": "Computer Science",
    "defaultRouteId": "64f8a1b2c3d4e5f6a7b8c9d1",
    "pickupStop": "Balkassar",
    "dropoffStop": "15 Chowk",
    "feeStatus": "paid"
  }
}
```

### Student Login
```http
POST /api/mobile/student/login
```

**Request Body:**
```json
{
  "email": "student@campus.com",
  "password": "student123"
}
```

### Driver Registration (Signup)
```http
POST /api/mobile/driver/register
```

**Request Body:**
```json
{
  "email": "driver@campus.com",
  "phone": "+1234567892",
  "licenseNo": "DL001234",
  "confirmPassword": "driver123"
}
```

### Driver Login
```http
POST /api/mobile/driver/login
```

**Request Body:**
```json
{
  "email": "driver@campus.com",
  "password": "driver123"
}
```

---

## Student Mobile App Endpoints

### Get QR Code
```http
GET /api/mobile/student/qr-code
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "qrCode": {
    "_id": "64f8a1b2c3d4e5f6a7b8c9d2",
    "studentId": "64f8a1b2c3d4e5f6a7b8c9d0",
    "qrToken": "QR_1703123456789_ABC123",
    "expiresAt": "2024-02-15T10:30:00.000Z",
    "isActive": true
  }
}
```

### Get Routes & Schedule
```http
GET /api/mobile/student/routes
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "route": {
    "_id": "64f8a1b2c3d4e5f6a7b8c9d1",
    "code": "R001",
    "name": "Balkassar Route",
    "description": "Route serving Balkassar and nearby pickup points",
    "distanceKm": 15.5,
    "isActive": true
  },
  "trips": [
    {
      "_id": "64f8a1b2c3d4e5f6a7b8c9d3",
      "routeId": "64f8a1b2c3d4e5f6a7b8c9d1",
      "busId": "64f8a1b2c3d4e5f6a7b8c9d4",
      "driverId": "64f8a1b2c3d4e5f6a7b8c9d5",
      "serviceDate": "2024-01-15T00:00:00.000Z",
      "shift": "morning",
      "status": "scheduled"
    }
  ],
  "pickupStop": "Balkassar",
  "dropoffStop": "15 Chowk"
}
```

### Mark Absence
```http
POST /api/mobile/student/absence
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "routeId": "64f8a1b2c3d4e5f6a7b8c9d1",
  "date": "2024-01-15",
  "shift": "morning",
  "reason": "personal",
  "note": "Not feeling well today"
}
```

**Response:**
```json
{
  "success": true,
  "absence": {
    "_id": "64f8a1b2c3d4e5f6a7b8c9d6",
    "studentId": "64f8a1b2c3d4e5f6a7b8c9d0",
    "routeId": "64f8a1b2c3d4e5f6a7b8c9d1",
    "date": "2024-01-15T00:00:00.000Z",
    "shift": "morning",
    "reason": "personal",
    "note": "Not feeling well today",
    "markedVia": "mobile"
  }
}
```

### Submit SOS Alert
```http
POST /api/mobile/student/sos
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "busId": "64f8a1b2c3d4e5f6a7b8c9d4",
  "location": {
    "latitude": 31.5204,
    "longitude": 74.3587
  },
  "addressText": "Near Engineering Block"
}
```

### Submit Complaint
```http
POST /api/mobile/student/complaint
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "busId": "64f8a1b2c3d4e5f6a7b8c9d4",
  "routeId": "64f8a1b2c3d4e5f6a7b8c9d1",
  "category": "Service Quality",
  "priority": "medium",
  "description": "Bus was late by 15 minutes at the North Gate stop"
}
```

---

## Driver Mobile App Endpoints

### Get Current Assignment
```http
GET /api/mobile/driver/assignment
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "assignment": {
    "_id": "64f8a1b2c3d4e5f6a7b8c9d7",
    "routeId": {
      "_id": "64f8a1b2c3d4e5f6a7b8c9d1",
      "code": "R001",
      "name": "Balkassar Route"
    },
    "busId": {
      "_id": "64f8a1b2c3d4e5f6a7b8c9d4",
      "code": "B001",
      "numberPlate": "ABC-1234",
      "model": "Toyota Coaster",
      "capacity": 30
    },
    "effectiveFrom": "2024-01-01T00:00:00.000Z",
    "isPrimary": true
  },
  "trip": {
    "_id": "64f8a1b2c3d4e5f6a7b8c9d3",
    "status": "scheduled",
    "shift": "morning"
  }
}
```

### Update Location (Real-time Tracking)
```http
POST /api/mobile/driver/location
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "busId": "64f8a1b2c3d4e5f6a7b8c9d4",
  "location": {
    "latitude": 31.5204,
    "longitude": 74.3587
  },
  "speedKph": 45,
  "heading": 90,
  "fuelLevelPct": 75,
  "odometerKm": 45000
}
```

### Scan QR Code (Boarding)
```http
POST /api/mobile/driver/scan
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "qrToken": "QR_1703123456789_ABC123",
  "busId": "64f8a1b2c3d4e5f6a7b8c9d4",
  "routeStopId": "64f8a1b2c3d4e5f6a7b8c9d8"
}
```

**Response:**
```json
{
  "success": true,
  "boarding": {
    "_id": "64f8a1b2c3d4e5f6a7b8c9d9",
    "tripId": "64f8a1b2c3d4e5f6a7b8c9d3",
    "studentId": "64f8a1b2c3d4e5f6a7b8c9d0",
    "result": "success",
    "qrToken": "QR_1703123456789_ABC123"
  },
  "student": {
    "_id": "64f8a1b2c3d4e5f6a7b8c9d0",
    "name": "Ali Hassan",
    "rollNo": "2024001"
  }
}
```

### Get Boarding History
```http
GET /api/mobile/driver/boarding
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "boardings": [
    {
      "_id": "64f8a1b2c3d4e5f6a7b8c9d9",
      "studentId": {
        "_id": "64f8a1b2c3d4e5f6a7b8c9d0",
        "name": "Ali Hassan",
        "rollNo": "2024001"
      },
      "routeStopId": {
        "_id": "64f8a1b2c3d4e5f6a7b8c9d8",
        "stopName": "Balkassar"
      },
      "scannedAt": "2024-01-15T08:02:30.000Z",
      "result": "success"
    }
  ]
}
```

### Update Trip Status
```http
PUT /api/mobile/driver/trip/:tripId/status
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "status": "ongoing"
}
```

**Status Options:**
- `scheduled` - Trip is scheduled
- `ongoing` - Trip has started
- `completed` - Trip has finished
- `cancelled` - Trip was cancelled

---

## Real-time Socket.io Events

### Connection
```javascript
// Connect to server
const socket = io('http://localhost:5000');

// Join driver room (for driver app)
socket.emit('join:driver', driverId);

// Join student room (for student app)
socket.emit('join:student', studentId);

// Join bus tracking room (for both)
socket.emit('join:bus', busId);
```

### Events

#### Bus Location Updates (Student App)
```javascript
socket.on('bus:location', (data) => {
  console.log('Bus location:', data);
  // data: { busId, driverId, location, speedKph, heading, timestamp }
});
```

#### Route Empty Notifications (Driver App)
```javascript
socket.on('route:empty', (data) => {
  console.log('Route empty:', data);
  // data: { routeId, date, shift, message, timestamp }
});
```

#### SOS Alerts (Admin Dashboard)
```javascript
socket.on('sos:alert', (data) => {
  console.log('SOS alert:', data);
  // data: { sosAlert, timestamp }
});
```

#### Trip Status Updates (Admin Dashboard)
```javascript
socket.on('trip:status_update', (data) => {
  console.log('Trip status:', data);
  // data: { tripId, status, driverId, timestamp }
});
```

---

## Error Responses

### Authentication Errors
```json
{
  "message": "No token provided"
}
```
```json
{
  "message": "Invalid token"
}
```
```json
{
  "message": "Access denied"
}
```

### Validation Errors
```json
{
  "message": "Student not found. Please contact admin to register your account."
}
```
```json
{
  "message": "Invalid QR code"
}
```

### Server Errors
```json
{
  "message": "Server error"
}
```

---

## Integration Notes

### 1. Authentication Flow
1. Admin creates student/driver records in database
2. Student/Driver registers using their credentials
3. System validates against existing records
4. JWT token issued for 30 days
5. Token used for all subsequent API calls

### 2. Real-time Features
- All location updates broadcast to connected clients
- SOS alerts immediately notify all admins
- Route absence notifications sent to assigned drivers
- Trip status changes broadcast to admin dashboard

### 3. QR Code System
- QR codes auto-generated with 30-day expiry
- Students can request new QR codes when expired
- QR tokens unique and cryptographically secure
- Boarding records track all scans with timestamps

### 4. Driver Credential Generation
- Admin creates driver record through dashboard
- System auto-generates secure password (8-char alphanumeric)
- Credentials shown to admin ONCE during creation
- Drivers use these credentials for first-time registration

### 5. Data Synchronization
- All changes immediately reflected across connected clients
- Socket.io ensures real-time updates
- Database serves as single source of truth
- Mobile apps cache data for offline functionality

---

## Testing Examples

### Student Registration & Login
```bash
# Register student
curl -X POST http://localhost:5000/api/mobile/student/register \
  -H "Content-Type: application/json" \
  -d '{
    "rollNo": "2024001",
    "email": "student@campus.com",
    "phone": "+1234567895",
    "department": "Computer Science",
    "confirmPassword": "student123"
  }'

# Login student
curl -X POST http://localhost:5000/api/mobile/student/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student@campus.com",
    "password": "student123"
  }'
```

### Driver Registration & Login
```bash
# Register driver
curl -X POST http://localhost:5000/api/mobile/driver/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "driver@campus.com",
    "phone": "+1234567892",
    "licenseNo": "DL001234",
    "confirmPassword": "driver123"
  }'

# Login driver
curl -X POST http://localhost:5000/api/mobile/driver/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "driver@campus.com",
    "password": "driver123"
  }'
```

### Get Student QR Code
```bash
curl -X GET http://localhost:5000/api/mobile/student/qr-code \
  -H "Authorization: Bearer <student_token>"
```

### Update Driver Location
```bash
curl -X POST http://localhost:5000/api/mobile/driver/location \
  -H "Authorization: Bearer <driver_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "busId": "64f8a1b2c3d4e5f6a7b8c9d4",
    "location": {
      "latitude": 31.5204,
      "longitude": 74.3587
    },
    "speedKph": 45,
    "heading": 90,
    "fuelLevelPct": 75,
    "odometerKm": 45000
  }'
```

---

## Support

For integration issues or questions:
1. Check server logs for detailed error messages
2. Verify JWT token format and expiration
3. Ensure Socket.io connection is established
4. Validate request body format matches documentation
5. Check network connectivity to backend server

Backend server runs on: `http://localhost:5000`
Socket.io endpoint: `ws://localhost:5000`
