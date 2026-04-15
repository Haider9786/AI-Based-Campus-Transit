# Campus Transit System - Integration Guide

## System Overview

This backend serves **three clients** sharing the **same MongoDB database**:

1. **Admin Dashboard** (Web - React) - Port 5173
2. **Student Mobile App** (Flutter/React Native)
3. **Driver Mobile App** (Flutter/React Native)
4. **AI/ML Services** (Python)

---

## Database Connection

All clients use the same MongoDB Atlas cluster:

```
MONGO_URI=mongodb+srv://shoabminhas_db_user:BnU3vVZErj9mzHru@cluster0.uzcsy7c.mongodb.net/campus_transit?retryWrites=true&w=majority&appName=Cluster0
```

**Important:** Do NOT create separate databases. All services must connect to `campus_transit` database.

---

## API Base URL

```
Development: http://localhost:5000
Production: https://your-domain.com (configure later)
```

---

## Authentication Endpoints

### 1. Admin Dashboard Login
```
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@campus.com",
  "password": "admin123"
}

Response:
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "admin": { "id", "name", "email", "role" }
}
```

### 2. Student Mobile App Login
```
POST /api/mobile/student/login
Content-Type: application/json

{
  "rollNo": "FA21-BCS-001",  // or use "email"
  "password": "FA21-BCS-001" // Default: rollNo (first time)
}

Response:
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id", "code", "rollNo", "name", "email",
    "phone", "department", "defaultRouteId",
    "pickupStop", "dropoffStop", "feeStatus"
  }
}
```

**First Login:** Students use their `rollNo` as password initially, then can set new password:
```
POST /api/mobile/student/set-password
{
  "rollNo": "FA21-BCS-001",
  "currentPassword": "FA21-BCS-001",
  "newPassword": "newSecurePassword"
}
```

### 3. Driver Mobile App Login
```
POST /api/mobile/driver/login
Content-Type: application/json

{
  "email": "driver@campus.com",  // or use "phone"
  "password": "LICENSE123"       // Default: licenseNo
}

Response:
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id", "code", "name", "email", "phone",
    "licenseNo", "assignedBusId", "status", "shift"
  }
}
```

---

## Real-Time Communication (Socket.io)

### Connection URL
```
ws://localhost:5000
```

### Mobile App Connection Example (React Native)
```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:5000', {
  transports: ['websocket'],
});

// Student joins tracking
socket.emit('join:student', studentId);
socket.emit('join:bus', busId); // To track specific bus

// Driver joins
socket.emit('join:driver', driverId);

// Listen for bus location updates
socket.on('bus:location', (data) => {
  console.log('Bus location:', data);
  // { busId, lat, lng, speed, timestamp }
});

// Driver sends location
socket.emit('location:update', {
  busId: 'bus_id_here',
  lat: 32.1234,
  lng: 74.5678,
  speed: 45,
  timestamp: new Date().toISOString()
});
```

### Flutter Connection Example
```dart
import 'package:socket_io_client/socket_io_client.dart' as IO;

final socket = IO.io('http://localhost:5000', <String, dynamic>{
  'transports': ['websocket'],
  'autoConnect': true,
});

// Join as driver
socket.emit('join:driver', driverId);

// Send location updates
socket.emit('location:update', {
  'busId': busId,
  'lat': position.latitude,
  'lng': position.longitude,
  'speed': position.speed,
  'timestamp': DateTime.now().toIso8601String(),
});

// Listen for updates
socket.on('bus:location', (data) {
  print('Bus location: $data');
});
```

### Events Reference

| Event | Direction | Payload | Description |
|-------|-----------|---------|-------------|
| `join:admin` | Client→Server | none | Admin joins admin room |
| `join:driver` | Client→Server | `driverId` | Driver joins |
| `join:student` | Client→Server | `studentId` | Student joins |
| `join:bus` | Client→Server | `busId` | Track specific bus |
| `location:update` | Client→Server | `{busId, lat, lng, speed}` | Driver sends location |
| `bus:location` | Server→Client | `{busId, lat, lng, speed}` | Live bus location |
| `sos:trigger` | Client→Server | `{type, location, message}` | Trigger SOS alert |
| `sos:alert` | Server→Client | SOS data | SOS notification |

---

## AI/ML Developer Integration

### Authentication
Use API key in header:
```
X-API-Key: ai_campus_transit_2024_secret_key
```

Or use JWT token from admin login.

### Data Endpoints for ML Training

#### 1. Historical Telemetry Data
```
GET /api/ai/telemetry/historical?busId=xxx&startDate=2024-01-01&endDate=2024-06-01&limit=1000
Headers: X-API-Key: ai_campus_transit_2024_secret_key
```

#### 2. Maintenance History (for predictive maintenance)
```
GET /api/ai/maintenance/history?busId=xxx&limit=500
```

#### 3. Trip Data (for route optimization)
```
GET /api/ai/trips/data?routeId=xxx&startDate=2024-01-01&limit=500
```

#### 4. Boarding Data (for demand prediction)
```
GET /api/ai/boarding/data?startDate=2024-01-01&limit=1000
```

#### 5. Bus Stats
```
GET /api/ai/buses/stats
```

### Sending Predictions to Dashboard

#### Maintenance Prediction
```
POST /api/ai/predictions/maintenance
Content-Type: application/json
X-API-Key: ai_campus_transit_2024_secret_key

{
  "busId": "mongo_bus_id",
  "predictedIssue": "Engine overheating likely",
  "confidence": 0.85,
  "recommendedAction": "Check coolant levels",
  "urgency": "high"
}
```

#### Route Optimization
```
POST /api/ai/predictions/route-optimization
{
  "routeId": "mongo_route_id",
  "suggestions": ["Add stop at X location", "Remove stop Y"],
  "estimatedTimeSaving": 15,
  "estimatedFuelSaving": 5
}
```

#### Demand Prediction
```
POST /api/ai/predictions/demand
{
  "routeId": "mongo_route_id",
  "date": "2024-06-15",
  "predictedDemand": 45,
  "confidence": 0.78
}
```

### Python Example
```python
import requests

API_BASE = "http://localhost:5000"
API_KEY = "ai_campus_transit_2024_secret_key"

headers = {
    "X-API-Key": API_KEY,
    "Content-Type": "application/json"
}

# Get telemetry data
response = requests.get(
    f"{API_BASE}/api/ai/telemetry/historical",
    headers=headers,
    params={"limit": 1000}
)
data = response.json()

# Send prediction
prediction = {
    "busId": "bus_id_here",
    "predictedIssue": "Brake wear detected",
    "confidence": 0.92,
    "recommendedAction": "Schedule brake inspection",
    "urgency": "medium"
}
requests.post(
    f"{API_BASE}/api/ai/predictions/maintenance",
    headers=headers,
    json=prediction
)
```

---

## Common API Endpoints (All Clients)

### Routes
```
GET  /api/routes           - List all routes
GET  /api/routes/:id       - Get route details with stops
```

### Buses
```
GET  /api/buses            - List all buses
GET  /api/buses/:id        - Get bus details
```

### Students (Protected)
```
GET  /api/students         - List students
GET  /api/students/:id     - Get student details
POST /api/students         - Create student (Admin only)
```

### SOS Alerts
```
POST /api/sos              - Create SOS alert
GET  /api/sos              - List SOS alerts
PUT  /api/sos/:id/resolve  - Resolve alert (Admin)
```

### Complaints
```
POST /api/complaints       - Submit complaint
GET  /api/complaints       - List complaints
```

---

## Database Models Reference

Key collections in MongoDB:

| Collection | Description |
|------------|-------------|
| `admins` | Dashboard admin users |
| `students` | Student records |
| `drivers` | Driver records |
| `buses` | Bus fleet |
| `routes` | Route definitions |
| `routestops` | Stops per route |
| `trips` | Trip records |
| `boardings` | QR scan records |
| `telemetries` | GPS/sensor data |
| `sosalerts` | Emergency alerts |
| `complaints` | User complaints |
| `maintenancerequests` | Maintenance tickets |
| `feepayments` | Fee transactions |

---

## Development Setup

### Backend (Already Running)
```bash
cd AI-Based-Campus-Transit-Admin/backend
npm install
npm run dev  # Runs on port 5000
```

### Frontend (Already Running)
```bash
cd AI-Based-Campus-Transit-Admin
npm install
npm run dev  # Runs on port 5173
```

### Environment Variables (.env)
```
PORT=5000
MONGO_URI=mongodb+srv://...
JWT_SECRET=super_secret_key_change_this
AI_API_KEY=ai_campus_transit_2024_secret_key
```

---

## Production Deployment Notes

1. **Change JWT_SECRET** to a strong random string
2. **Change AI_API_KEY** to a secure key
3. **Update CORS origins** in server.js for production domains
4. **Use HTTPS** for all API calls
5. **Whitelist production IPs** in MongoDB Atlas

---

## Contact

- **Web Developer (Admin Dashboard):** You
- **App Developer:** Share this guide
- **AI Developer:** Share this guide

All developers should use the same database to ensure data consistency.
