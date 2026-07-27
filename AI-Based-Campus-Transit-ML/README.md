# AI-Based Campus Transit ML Service

Python Flask service for AI/ML algorithms powering the campus transit system.

## Algorithms Implemented

### 1. Route Optimization (Google OR-Tools VRP)
- **Algorithm**: Vehicle Routing Problem solver using constraint programming
- **Purpose**: Generate optimal daily bus routes minimizing distance, fuel, and wait time
- **Input**: GPS coordinates of stops, number of buses, capacities, absence data
- **Output**: Optimized route schedules for each driver

### 2. Predictive Maintenance (Linear Regression)
- **Algorithm**: Supervised ML using Linear Regression
- **Purpose**: Predict days until next service for each bus
- **Input**: Mileage, daily hours, trips, days since service, engine hours
- **Output**: Predicted days remaining, automated alerts below threshold

### 3. Smart Stop Suggestions (K-Means Clustering)
- **Algorithm**: Unsupervised ML using K-Means Clustering
- **Purpose**: Recommend optimal bus stop locations based on student distribution
- **Input**: Student GPS coordinates, desired number of stops (k)
- **Output**: Cluster centroids as recommended stop coordinates

## Installation

```bash
cd AI-Based-Campus-Transit-ML
pip install -r requirements.txt
```

## Configuration

Edit `.env` file:
```
MONGODB_URI=mongodb://shoabminhas_db_user:OS3mWNlEVYfkKrQp@ac-sduullb-shard-00-00.uzcsy7c.mongodb.net:27017,...
FLASK_PORT=5001
FLASK_HOST=127.0.0.1
```

## Running the Service

```bash
python app.py
```

The service will start on `http://127.0.0.1:5001`

## API Endpoints

### Health Check
```
GET /health
```

### Route Optimization
```
POST /api/optimize-routes
Content-Type: application/json

{
  "date": "2024-01-15",
  "num_buses": 5,
  "bus_capacities": [40, 40, 35, 35, 30]
}
```

### Predictive Maintenance
```
POST /api/predict-maintenance
Content-Type: application/json

{
  "bus_id": "bus123"  // Optional - if not provided, predicts for all buses
}
```

### Stop Suggestions
```
POST /api/suggest-stops
Content-Type: application/json

{
  "k": 10,
  "route_id": "route123"  // Optional
}
```

## Integration with Node.js Backend

The Node.js backend (`AI-Based-Campus-Transit-Admin/backend`) proxies requests to this Python service via `/api/ai/*` endpoints with automatic fallback to local implementation if Python service is unavailable.

## Database Collections Created

- `optimizedroutes`: Stores route optimization results
- `maintenancepredictions`: Stores maintenance predictions
- `stopsuggestions`: Stores stop suggestion results
