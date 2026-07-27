# AI-Based Campus Transit System

Final Year Project:Intelligent transport management system built for University of Chakwal's campus bus network.

**Stack:** React Native | React.js | Node.js | Express.js | MongoDB | Python (OR-Tools, scikit-learn)
**Status:** Final Year Project, completed 2026. Deployment to Render/Vercel in progress.

---

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [AI Modules](#ai-modules)
4. [Data Flow](#data-flow)
5. [API Overview](#api-overview)
6. [Dataset](#dataset)
7. [Setup and Installation](#setup-and-installation)
8. [Challenges and Lessons Learned](#challenges-and-lessons-learned)
9. [Screenshots](#screenshots)
10. [Development Timeline](#development-timeline)
11. [Future Work](#future-work)

---

## Overview

University of Chakwal runs multiple campus bus routes with no digital tracking, no route optimization, and no data-driven maintenance planning. This project replaces that with a role-based system covering three user types (student, driver, admin) and three integrated AI modules that optimize routing, recommend stop locations, and predict maintenance needs.

---

## Architecture

```
                    +---------------------------+
                    |     MongoDB Atlas          |
                    |  (Users, Routes, Trips,    |
                    |   GPS logs, Payroll)       |
                    +-------------+---------------+
                                  |
                    +-------------v---------------+
                    |   Node.js / Express API     |
                    |   (Auth, Routes, Trips,     |
                    |    Payroll, GPS ingestion)  |
                    +------+---------------+-------+
                           |               |
         +-----------------+               +------------------+
         |                                                     |
+--------v---------+                              +------------v----------+
|  React Native App  |                              |  React.js Admin Panel |
|  (Students/Drivers) |                              |  (Route mgmt, fleet,  |
|  - Live bus tracking|                              |   payroll dashboard)  |
|  - Route info        |                              +------------------------+
+---------------------+
         |
         | GPS coordinates (periodic push)
         v
+---------------------------+
|   Python ML Service        |
|   - OR-Tools VRP solver    |
|   - K-Means stop clustering|
|   - Regression maintenance |
+---------------------------+
```

**Components:**
- **Mobile app (React Native):** student/driver-facing, shows live bus location, route ETA, and (for drivers) trip logging that feeds payroll
- **Admin dashboard (React.js):** route configuration, fleet overview, payroll review, triggers for re-running optimization
- **API (Node/Express):** central layer handling auth, CRUD for routes/trips, and ingesting GPS pings from the mobile app into MongoDB
- **ML service (Python):** runs separately from the main API; consumes trip/GPS data and outputs optimized routes, recommended stops, and maintenance flags

---

## AI Modules

### 1. Route Optimization — Google OR-Tools (Vehicle Routing Problem)

Models each bus route as a VRP instance: stops as nodes, travel time/distance as edge weights, and vehicle capacity as a constraint. OR-Tools' routing solver is used to find a near-optimal stop sequence that minimizes total route time while respecting capacity limits.

**Inputs:** stop coordinates, student count per stop, vehicle capacity, time windows
**Output:** ordered stop sequence per bus, minimizing total travel distance

### 2. Smart Bus Stop Recommendation — K-Means Clustering

Historical student pickup/drop-off GPS coordinates are clustered using K-Means to identify natural stop locations that minimize average walking distance across the student population, rather than relying on manually chosen stops.

**Inputs:** student home/pickup GPS coordinates (from the 1,000+ record dataset)
**Output:** recommended cluster centroids as candidate stop locations, evaluated against current stop placement

### 3. Predictive Maintenance — Regression Model

A regression model trained on trip frequency, mileage, and route terrain/conditions predicts when a given bus is approaching a maintenance threshold, flagging it in the admin dashboard before a breakdown occurs.

**Inputs:** per-bus mileage, trip count, route type
**Output:** maintenance risk score per bus, surfaced to admin

---

## Data Flow

1. Driver's app pushes GPS coordinates periodically during an active trip.
2. API ingests and stores GPS pings in MongoDB, tagged to the active trip/route.
3. On trip completion, trip data (distance, duration, driver) feeds the payroll calculation.
4. Accumulated GPS/trip data periodically feeds the ML service for route re-optimization and stop recommendations.
5. Admin dashboard pulls current routes, live bus positions, payroll summaries, and maintenance flags from the API.

---

## API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/login` | Student/driver/admin login |
| GET | `/api/routes` | List all active routes |
| POST | `/api/trips/start` | Driver starts a trip |
| POST | `/api/trips/:id/gps` | Push live GPS coordinate |
| GET | `/api/trips/:id/eta` | Get ETA for a route/trip |
| GET | `/api/payroll/:driverId` | Get driver's calculated payroll |
| POST | `/api/admin/optimize-routes` | Trigger OR-Tools re-optimization |

---

## Dataset

The system was tested against a dataset of 1,000+ student records generated from real GPS coordinates collected across three actual University of Chakwal bus routes.

---

## Setup and Installation

**Backend / Admin Dashboard**
```bash
npm install
npm start
```

**Mobile App**
```bash
cd AI-Based-Campus-Transit-App
npm install
npx react-native run-android   # or run-ios
```

**ML Modules**
```bash
cd AI-Based-Campus-Transit-ML
pip install -r requirements.txt
python route_optimizer.py
```


---


## Development Timeline

This project was built over approximately one year as a Final Year Project, developed incrementally but not committed to GitHub during that process. It was pushed as a single complete snapshot after university submission, which is why the commit history is short relative to the scope of the work. Ongoing improvements (deployment fixes, bug patches) are being committed incrementally from this point forward as the backend is deployed to Render and the frontend to Vercel.

---

## Future Work

- Complete production deployment (Render backend, Vercel frontend)
- Add automated tests for the API and ML modules
- Expand dataset beyond the initial 1,000+ record sample
- Add real-time push notifications for ETA changes

---

## Author

Shahab Haider Minhas
BS Information Technology, University of Chakwal (2026)
