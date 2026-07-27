"""
Algorithm 2: Predictive Maintenance Using Linear Regression with Threshold-Based Alerting

This module uses a Linear Regression model trained on historical vehicle usage data to predict
how many days remain before each bus requires servicing. It shifts from reactive to proactive
maintenance by predicting failures before they occur.

Input: Total kilometers driven, daily operational hours, trips completed, days since last service, engine hours
Output: Predicted days remaining until next service, automated alert if below threshold
"""

import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import StandardScaler
from datetime import datetime, timedelta
import json
import pandas as pd
import os


class PredictiveMaintenanceModel:
    """
    Linear Regression model for predicting maintenance intervals.
    Trained on historical vehicle service records.
    """
    
    def __init__(self):
        self.model = LinearRegression()
        self.scaler = StandardScaler()
        self.is_trained = False
        self.feature_names = ['mileage_km', 'daily_hours', 'trips_per_day', 'days_since_service', 'engine_hours']
    
    def train(self, training_data):
        """
        Train the model on historical maintenance data.
        
        Args:
            training_data: List of dicts with features and target
                [{
                    'mileage_km': 50000,
                    'daily_hours': 8,
                    'trips_per_day': 12,
                    'days_since_service': 30,
                    'engine_hours': 240,
                    'days_until_service': 7  # target
                }, ...]
        """
        X = []
        y = []
        
        for record in training_data:
            features = [
                record.get('mileage_km', 0),
                record.get('daily_hours', 0),
                record.get('trips_per_day', 0),
                record.get('days_since_service', 0),
                record.get('engine_hours', 0)
            ]
            X.append(features)
            y.append(record.get('days_until_service', 0))
        
        X = np.array(X)
        y = np.array(y)
        
        # Scale features
        X_scaled = self.scaler.fit_transform(X)
        
        # Train model
        self.model.fit(X_scaled, y)
        self.is_trained = True
        
        return {
            'success': True,
            'samples': len(training_data),
            'r2_score': self.model.score(X_scaled, y)
        }
    
    def predict(self, features):
        """
        Predict days until next service for a vehicle.
        
        Args:
            features: {
                'mileage_km': 50000,
                'daily_hours': 8,
                'trips_per_day': 12,
                'days_since_service': 30,
                'engine_hours': 240
            }
        
        Returns:
            Predicted days until service required
        """
        if not self.is_trained:
            # Return a conservative estimate if model not trained
            # Based on simple heuristic: 1000 km per service interval
            mileage = features.get('mileage_km', 0)
            return max(0, 100 - (mileage % 1000) / 10)
        
        X = np.array([[
            features.get('mileage_km', 0),
            features.get('daily_hours', 0),
            features.get('trips_per_day', 0),
            features.get('days_since_service', 0),
            features.get('engine_hours', 0)
        ]])
        
        X_scaled = self.scaler.transform(X)
        prediction = self.model.predict(X_scaled)[0]
        
        return max(0, prediction)  # Ensure non-negative


def load_telemetry_dataset():
    """
    Load bus telemetry dataset from CSV file.
    Returns DataFrame with bus telemetry information.
    """
    dataset_path = os.path.join(os.path.dirname(__file__), '..', '..', 'datasets', 'bus_telemetry.csv')
    if os.path.exists(dataset_path):
        return pd.read_csv(dataset_path)
    return None


# Global model instance
maintenance_model = PredictiveMaintenanceModel()


def predict_maintenance(db, request_data):
    """
    Main function to predict maintenance requirements for a bus or entire fleet.
    
    Args:
        db: MongoDB database instance
        request_data: {
            "bus_id": "bus123"  # Optional: if not provided, predict for all buses
        }
    
    Returns:
        {
            "success": true,
            "predictions": [
                {
                    "bus_id": "bus1",
                    "bus_code": "BUS-001",
                    "predicted_days_remaining": 5,
                    "alert_triggered": true,
                    "alert_level": "critical",
                    "recommendation": "Schedule service immediately"
                },
                ...
            ]
        }
    """
    try:
        bus_id = request_data.get('bus_id')
        alert_threshold = 7  # days
        
        # Load telemetry dataset for training data
        telemetry_df = load_telemetry_dataset()
        
        # Convert to training data format
        training_data = []
        
        if telemetry_df is not None and not telemetry_df.empty:
            # Use dataset to generate training features
            # Group by bus_id to get aggregated statistics
            bus_groups = telemetry_df.groupby('bus_id')
            
            for bus_id_group, group in bus_groups:
                # Calculate features from telemetry data
                total_km = group['odometer_km'].max() - group['odometer_km'].min()
                avg_speed = group['speed_kmh'].mean()
                avg_fuel = group['fuel_level_%'].mean()
                avg_engine_temp = group['engine_temp_c'].mean()
                avg_rpm = group['rpm'].mean()
                
                # Estimate days since service based on odometer
                days_since_service = int(total_km / 100)  # Assuming 100 km per day average
                
                training_data.append({
                    'mileage_km': total_km,
                    'daily_hours': 8,  # Fixed assumption
                    'trips_per_day': len(group[group['trip_status'] == 'Departed']) / max(1, group['date'].nunique()),
                    'days_since_service': days_since_service,
                    'engine_hours': days_since_service * 8,
                    'days_until_service': max(1, 30 - days_since_service % 30)  # Target: days until next service
                })
        else:
            # Fallback to database maintenance actions
            maintenance_actions = db['maintenanceactions'].find({
                'performedAt': {'$exists': True},
                'cost': {'$exists': True}
            }).sort('performedAt', -1).limit(100)
            
            for action in maintenance_actions:
                training_data.append({
                    'mileage_km': action.get('mileageAtService', 50000),
                    'daily_hours': 8,
                    'trips_per_day': 12,
                    'days_since_service': 30,
                    'engine_hours': 240,
                    'days_until_service': 7
                })
        
        # Train model if we have enough data
        if len(training_data) >= 10:
            maintenance_model.train(training_data)
        
        # Fetch buses to predict for
        buses_collection = db['buses']
        if bus_id:
            buses = list(buses_collection.find({'_id': bus_id}))
        else:
            buses = list(buses_collection.find({'status': 'active'}))
        
        predictions = []
        
        for bus in buses:
            # Fetch current vehicle telemetry
            telemetry = db['telemetry'].find_one({'busId': bus.get('_id')})
            
            # Fetch last maintenance action
            last_maintenance = db['maintenanceactions'].find_one(
                {'busId': bus.get('_id')},
                sort=[('performedAt', -1)]
            )
            
            # Calculate days since last service
            days_since_service = 0
            if last_maintenance and last_maintenance.get('performedAt'):
                last_service_date = last_maintenance['performedAt']
                if isinstance(last_service_date, str):
                    last_service_date = datetime.fromisoformat(last_service_date.replace('Z', '+00:00'))
                days_since_service = (datetime.now() - last_service_date).days
            
            # Calculate features
            current_mileage = bus.get('mileageKm', 0)
            if telemetry:
                current_mileage = telemetry.get('mileage', current_mileage)
            
            features = {
                'mileage_km': current_mileage,
                'daily_hours': 8,  # Assume 8 hours per day
                'trips_per_day': 12,  # Assume 12 trips per day
                'days_since_service': days_since_service,
                'engine_hours': days_since_service * 8  # Approximate
            }
            
            # Predict
            predicted_days = maintenance_model.predict(features)
            predicted_days = round(predicted_days, 1)
            
            # Determine alert level
            alert_triggered = predicted_days <= alert_threshold
            alert_level = 'none'
            recommendation = 'No action required'
            
            if predicted_days <= 3:
                alert_level = 'critical'
                recommendation = 'Schedule service immediately - high risk of breakdown'
            elif predicted_days <= 7:
                alert_level = 'warning'
                recommendation = 'Schedule service within the next week'
            elif predicted_days <= 14:
                alert_level = 'info'
                recommendation = 'Plan service for next maintenance window'
            
            predictions.append({
                'bus_id': str(bus.get('_id')),
                'bus_code': bus.get('code'),
                'predicted_days_remaining': predicted_days,
                'alert_triggered': alert_triggered,
                'alert_level': alert_level,
                'recommendation': recommendation,
                'current_mileage': current_mileage,
                'days_since_service': days_since_service,
                'predicted_at': datetime.now().isoformat()
            })
        
        # Store predictions in database
        predictions_collection = db['maintenancepredictions']
        for pred in predictions:
            predictions_collection.update_one(
                {'bus_id': pred['bus_id']},
                {'$set': pred},
                upsert=True
            )
        
        # Trigger alerts for critical predictions
        critical_predictions = [p for p in predictions if p['alert_level'] == 'critical']
        
        if critical_predictions:
            # Store in maintenance requests for admin dashboard
            requests_collection = db['maintenancerequests']
            for pred in critical_predictions:
                requests_collection.update_one(
                    {
                        'busId': pred['bus_id'],
                        'status': 'pending',
                        'issue': {'$regex': 'Predictive maintenance', '$options': 'i'}
                    },
                    {
                        '$set': {
                            'busId': pred['bus_id'],
                            'issue': f'Predictive maintenance alert: {pred["recommendation"]}',
                            'priority': 'critical',
                            'status': 'pending',
                            'predictedDueAt': (datetime.now() + timedelta(days=pred['predicted_days_remaining'])).isoformat(),
                            'mileageKm': pred['current_mileage'],
                            'createdAt': datetime.now(),
                            'updatedAt': datetime.now()
                        }
                    },
                    upsert=True
                )
        
        return {
            'success': True,
            'predictions': predictions,
            'critical_alerts': len(critical_predictions),
            'threshold_days': alert_threshold
        }
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return {
            'success': False,
            'error': str(e)
        }
