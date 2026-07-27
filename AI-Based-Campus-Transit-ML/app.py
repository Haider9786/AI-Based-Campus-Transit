from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
from dotenv import load_dotenv
import os
import sys

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)

# MongoDB connection
MONGODB_URI = os.getenv('MONGODB_URI')
client = MongoClient(MONGODB_URI)
db = client.get_database()

# Import algorithm modules
from algorithms.route_optimization import optimize_routes
from algorithms.predictive_maintenance import predict_maintenance
from algorithms.stop_suggestions import suggest_stops

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'service': 'AI-Based-Campus-Transit-ML'})

@app.route('/api/optimize-routes', methods=['POST'])
def route_optimization_endpoint():
    """
    Trigger route optimization using Google OR-Tools VRP
    Input: {
        "date": "2024-01-15",
        "num_buses": 5,
        "bus_capacities": [40, 40, 35, 35, 30]
    }
    """
    try:
        data = request.json
        result = optimize_routes(db, data)
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/predict-maintenance', methods=['POST'])
def predictive_maintenance_endpoint():
    """
    Trigger predictive maintenance using Linear Regression
    Input: {
        "bus_id": "bus123"
    }
    """
    try:
        data = request.json
        result = predict_maintenance(db, data)
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/suggest-stops', methods=['POST'])
def stop_suggestions_endpoint():
    """
    Trigger smart bus stop suggestions using K-Means Clustering
    Input: {
        "k": 10,
        "route_id": "route123"
    }
    """
    try:
        data = request.json
        result = suggest_stops(db, data)
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    port = int(os.getenv('FLASK_PORT', 5001))
    host = os.getenv('FLASK_HOST', '127.0.0.1')
    print(f"Starting ML Service on {host}:{port}")
    app.run(host=host, port=port, debug=True)
