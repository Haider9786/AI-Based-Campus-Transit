"""
Algorithm 3: Smart Bus Stop Suggestions Using K-Means Clustering

This module uses K-Means Clustering, an unsupervised machine learning algorithm, to analyze
the geographic distribution of student pickup requests and recommend optimal locations for
new or relocated bus stops.

Input: Latitude and longitude coordinates of student pickup requests, value of k (number of stops)
Output: K cluster centroids representing recommended GPS coordinates for bus stops
"""

import numpy as np
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from datetime import datetime
import pandas as pd
import os

KHEWAL_MAIN_STOP = {
    'name': 'Khewal main stop',
    'latitude': 32.89541269522301,
    'longitude': 72.96189816370095,
}

KHEWAL_ALIAS_COORDS = [
    {'name': 'Khewal (A)', 'latitude': 32.89247222222222, 'longitude': 72.9515},
    {'name': 'Khewal (B)', 'latitude': 32.89713888888889, 'longitude': 72.96813888888889},
]


def snap_khewal_hub(latitude, longitude):
    candidates = [KHEWAL_MAIN_STOP, *KHEWAL_ALIAS_COORDS]
    for candidate in candidates:
        lat_diff = abs(latitude - candidate['latitude'])
        lng_diff = abs(longitude - candidate['longitude'])
        if lat_diff <= 0.02 and lng_diff <= 0.02:
            return {
                'stop_name': KHEWAL_MAIN_STOP['name'],
                'latitude': KHEWAL_MAIN_STOP['latitude'],
                'longitude': KHEWAL_MAIN_STOP['longitude'],
                'is_shared_hub': True,
                'merged_from': candidate['name']
            }
    return None


def load_student_dataset():
    """
    Load student pickup dataset from CSV file.
    Returns DataFrame with student pickup information.
    """
    dataset_path = os.path.join(os.path.dirname(__file__), '..', '..', 'datasets', 'student_pickup_dataset.csv')
    if os.path.exists(dataset_path):
        return pd.read_csv(dataset_path)
    return None


def suggest_stops(db, request_data):
    """
    Main function to suggest optimal bus stop locations using K-Means Clustering.
    
    Args:
        db: MongoDB database instance
        request_data: {
            "k": 10,
            "route_id": "route123"
        }
    
    Returns:
        {
            "success": true,
            "suggestions": [
                {
                    "stop_id": "suggested_1",
                    "latitude": 32.935,
                    "longitude": 72.861,
                    "student_count": 45,
                    "avg_distance_to_students": 0.5,
                    "radius_km": 1.2
                },
                ...
            ],
            "total_students": 200,
            "silhouette_score": 0.65,
            "optimization_details": {...}
        }
    """
    try:
        k = request_data.get('k')
        route_id = request_data.get('route_id')
        
        # Dynamically determine k if not provided but route_id is available
        if k is None and route_id:
            optimal_result = find_optimal_k(db, max_k=20, route_id=route_id)
            if optimal_result.get('success'):
                k = optimal_result.get('recommended_k', 10)
            else:
                k = 10  # Fallback to default
        elif k is None:
            k = 10  # Default when no route specified
        
        # Validate k value
        if k < 2 or k > 50:
            return {
                'success': False,
                'error': 'k must be between 2 and 50'
            }
        
        # Load student dataset for location data
        student_df = load_student_dataset()
        
        # Extract coordinates
        coordinates = []
        student_data = []
        
        if student_df is not None and not student_df.empty:
            # Use dataset to get student locations
            if route_id:
                # Filter by route_id if provided
                filtered_df = student_df[student_df['route_id'] == route_id]
            else:
                filtered_df = student_df
            
            for _, row in filtered_df.iterrows():
                lat = row.get('student_lat')
                lng = row.get('student_lng')
                
                if pd.notna(lat) and pd.notna(lng):
                    coordinates.append([lat, lng])
                    student_data.append({
                        'student_id': row.get('student_id', 'unknown'),
                        'route_id': row.get('route_id'),
                        'current_stop_id': row.get('pickup_stop')
                    })
        else:
            # Fallback to database
            students_collection = db['students']
            query = {'status': 'active'}
            
            if route_id:
                query['routeId'] = route_id
            
            students = list(students_collection.find(query, {
                'homeAddress': 1,
                'latitude': 1,
                'longitude': 1,
                'routeId': 1,
                'stopId': 1
            }))
            
            if not students:
                return {
                    'success': False,
                    'error': 'No students found with location data'
                }
            
            for student in students:
                lat = student.get('latitude')
                lon = student.get('longitude')
                
                # If lat/lon not directly stored, try to extract from homeAddress
                if lat is None or lon is None:
                    home_address = student.get('homeAddress', {})
                    if isinstance(home_address, dict):
                        lat = home_address.get('latitude')
                        lon = home_address.get('longitude')
                
                if lat is not None and lon is not None:
                    coordinates.append([lat, lon])
                    student_data.append({
                        'student_id': str(student.get('_id')),
                        'route_id': str(student.get('routeId')) if student.get('routeId') else None,
                        'current_stop_id': str(student.get('stopId')) if student.get('stopId') else None
                    })
        
        if len(coordinates) < k:
            return {
                'success': False,
                'error': f'Not enough students ({len(coordinates)}) for {k} clusters. Need at least {k} students.'
            }
        
        coordinates = np.array(coordinates)
        
        # Perform K-Means clustering
        kmeans = KMeans(
            n_clusters=k,
            init='k-means++',
            n_init=10,
            max_iter=300,
            random_state=42
        )
        
        kmeans.fit(coordinates)
        
        # Get cluster labels and centroids
        labels = kmeans.labels_
        centroids = kmeans.cluster_centers_
        
        # Calculate silhouette score (measure of cluster quality)
        if len(coordinates) > k:
            silhouette = silhouette_score(coordinates, labels)
        else:
            silhouette = 0
        
        # Analyze each cluster
        suggestions = []
        
        for i in range(k):
            # Get all students in this cluster
            cluster_indices = np.where(labels == i)[0]
            cluster_students = [student_data[idx] for idx in cluster_indices]
            cluster_coordinates = coordinates[cluster_indices]
            
            # Calculate centroid
            centroid = centroids[i]
            
            # Calculate average distance from centroid to all students in cluster
            distances = []
            for coord in cluster_coordinates:
                # Haversine distance in km
                lat1, lon1 = np.radians(centroid[0]), np.radians(centroid[1])
                lat2, lon2 = np.radians(coord[0]), np.radians(coord[1])
                
                dlat = lat2 - lat1
                dlon = lon2 - lon1
                
                a = np.sin(dlat/2)**2 + np.cos(lat1) * np.cos(lat2) * np.sin(dlon/2)**2
                c = 2 * np.arcsin(np.sqrt(a))
                distance = 6371 * c  # Earth's radius in km
                
                distances.append(distance)
            
            avg_distance = np.mean(distances)
            max_distance = np.max(distances)
            
            # Check if there's an existing stop near this centroid
            existing_stops = db['routestops'].find({
                'latitude': {'$gte': centroid[0] - 0.01, '$lte': centroid[0] + 0.01},
                'longitude': {'$gte': centroid[1] - 0.01, '$lte': centroid[1] + 0.01}
            })
            
            nearby_stop = list(existing_stops)
            
            hub_stop = snap_khewal_hub(float(centroid[0]), float(centroid[1]))

            suggestions.append({
                'suggestion_id': f'suggested_{i}',
                'latitude': hub_stop['latitude'] if hub_stop else float(centroid[0]),
                'longitude': hub_stop['longitude'] if hub_stop else float(centroid[1]),
                'stop_name': hub_stop['stop_name'] if hub_stop else f'Suggested Main Road Stop {i + 1}',
                'student_count': len(cluster_students),
                'avg_distance_to_students': round(avg_distance, 3),
                'max_distance_to_students': round(max_distance, 3),
                'radius_km': round(max_distance, 3),
                'nearby_existing_stop': len(nearby_stop) > 0,
                'existing_stop_id': str(nearby_stop[0]['_id']) if nearby_stop else None,
                'students': cluster_students[:10]  # Limit to first 10 for response size
            })
        
        # Sort by student count (descending)
        suggestions.sort(key=lambda x: x['student_count'], reverse=True)
        
        # Store suggestions in database
        suggestions_collection = db['stopsuggestions']
        result = suggestions_collection.insert_one({
            'k': k,
            'route_id': route_id,
            'suggestions': suggestions,
            'total_students': len(student_data),
            'silhouette_score': silhouette,
            'createdAt': datetime.now()
        })
        
        return {
            'success': True,
            'suggestions': suggestions,
            'total_students': len(student_data),
            'k': k,
            'silhouette_score': round(silhouette, 3),
            'optimization_id': str(result.inserted_id),
            'optimization_details': {
                'algorithm': 'K-Means Clustering',
                'init_method': 'k-means++',
                'n_init': 10,
                'max_iter': 300,
                'converged': kmeans.n_iter_ < 300
            }
        }
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return {
            'success': False,
            'error': str(e)
        }


def find_optimal_k(db, max_k=20, route_id=None):
    """
    Helper function to find the optimal number of clusters using the Elbow Method.
    
    Args:
        db: MongoDB database instance
        max_k: Maximum k to test
        route_id: Optional route filter
    
    Returns:
        {
            "k_values": [2, 3, 4, ...],
            "inertias": [...],
            "silhouette_scores": [...],
            "recommended_k": 8
        }
    """
    try:
        # Fetch student data (same as suggest_stops)
        students_collection = db['students']
        query = {'status': 'active'}
        
        if route_id:
            query['routeId'] = route_id
        
        students = list(students_collection.find(query, {
            'latitude': 1,
            'longitude': 1
        }))
        
        coordinates = []
        for student in students:
            lat = student.get('latitude')
            lon = student.get('longitude')
            
            if lat is None or lon is None:
                home_address = student.get('homeAddress', {})
                if isinstance(home_address, dict):
                    lat = home_address.get('latitude')
                    lon = home_address.get('longitude')
            
            if lat is not None and lon is not None:
                coordinates.append([lat, lon])
        
        if len(coordinates) < 2:
            return {
                'success': False,
                'error': 'Not enough students for clustering analysis'
            }
        
        coordinates = np.array(coordinates)
        
        k_values = range(2, min(max_k + 1, len(coordinates)))
        inertias = []
        silhouette_scores = []
        
        for k in k_values:
            kmeans = KMeans(n_clusters=k, random_state=42, n_init=10)
            kmeans.fit(coordinates)
            
            inertias.append(kmeans.inertia_)
            
            if len(coordinates) > k:
                score = silhouette_score(coordinates, kmeans.labels_)
                silhouette_scores.append(score)
            else:
                silhouette_scores.append(0)
        
        # Find elbow point (simple heuristic: point of maximum curvature)
        if len(inertias) > 2:
            diffs = np.diff(inertias)
            diffs2 = np.diff(diffs)
            elbow_idx = np.argmax(diffs2) + 1
            recommended_k = k_values[elbow_idx]
        else:
            recommended_k = k_values[0]
        
        return {
            'success': True,
            'k_values': list(k_values),
            'inertias': inertias,
            'silhouette_scores': silhouette_scores,
            'recommended_k': recommended_k
        }
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return {
            'success': False,
            'error': str(e)
        }
