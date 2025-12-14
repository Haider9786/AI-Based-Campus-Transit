# Backend (Node/Express + MongoDB)

## Quick start
1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env` in `backend/`:
   ```
   MONGO_URI=mongodb://transit_admin:strong_password_here@localhost:27017/transit?authSource=transit
   JWT_SECRET=replace_me
   PORT=5000
   ```
3. Ensure MongoDB is running locally (Windows service or `mongod`).
4. Start server:
   ```bash
   node server.js   # or install nodemon and run npm run dev
   ```
5. Seed first admin (one-time):
   ```
   POST http://localhost:5000/api/auth/seed-admin
   { "name": "Super Admin", "email": "admin@campus.com", "password": "admin123", "role": "admin" }
   ```

## Create Mongo user (optional but recommended)
Open `mongosh` and run:
```bash
use transit
db.createUser({
  user: "transit_admin",
  pwd:  "strong_password_here",
  roles: [{ role: "readWrite", db: "transit" }]
})
```

## Collections modeled
- Admins, Students (+QR codes), Drivers, Buses, Routes/Stops/Assignments, Trips/TripStops/Boardings
- Fees (plans, payments)
- Driver attendance, payroll runs, driver payouts
- Maintenance requests/actions, telemetry logs
- Complaints + updates, SOS alerts + actions
- Audit logs

Indexes and enums are defined in each model file under `backend/models`.
