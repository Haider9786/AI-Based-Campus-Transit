"""
Algorithm 1: Route Optimization Using Google OR-Tools (Vehicle Routing Problem)

This module solves the Vehicle Routing Problem (VRP) to generate optimal daily bus routes.
It uses constraint programming and local search heuristics to minimize total travel distance,
fuel consumption, and student waiting time.

Input: GPS coordinates of active bus stops, number of buses, passenger capacities, absence data
Output: Optimized route schedules assigned to each driver
"""

from ortools.constraint_solver import routing_enums_pb2
from ortools.constraint_solver import pywrapcp
import math
import pandas as pd
import os
from datetime import datetime, timedelta

KHEWAL_MAIN_STOP = {
    'name': 'Khewal main stop',
    'lat': 32.89541269522301,
    'lng': 72.96189816370095,
}

KHEWAL_ALIASES = {
    'khewal',
    'khewal main stop',
    'khewal (a)',
    'khewal a',
    'khewal (b)',
    'khewal b',
}


def normalize_stop_name(name):
    if not name:
        return name
    return KHEWAL_MAIN_STOP['name'] if str(name).strip().lower() in KHEWAL_ALIASES else str(name).strip()


def haversine_distance(lat1, lon1, lat2, lon2):
    """
    Calculate the great-circle distance between two points on Earth using Haversine formula.
    Returns distance in kilometers.
    """
    R = 6371  # Earth's radius in kilometers
    
    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    delta_lat = math.radians(lat2 - lat1)
    delta_lon = math.radians(lon2 - lon1)
    
    a = (math.sin(delta_lat / 2) ** 2 +
         math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    
    return R * c


def create_distance_matrix(locations):
    """
    Create a distance matrix from a list of (lat, lon) tuples.
    """
    n = len(locations)
    distance_matrix = [[0] * n for _ in range(n)]
    
    for i in range(n):
        for j in range(n):
            if i != j:
                distance_matrix[i][j] = int(haversine_distance(
                    locations[i][0], locations[i][1],
                    locations[j][0], locations[j][1]
                ) * 1000)  # Convert to meters for OR-Tools
    
    return distance_matrix


def load_student_dataset():
    """
    Load student pickup dataset from CSV file.
    Returns DataFrame with student pickup information.
    """
    dataset_path = os.path.join(os.path.dirname(__file__), '..', '..', 'datasets', 'student_pickup_dataset.csv')
    if os.path.exists(dataset_path):
        return pd.read_csv(dataset_path)
    return None


def optimize_routes(db, request_data):
    """
    Main function to optimize bus routes using OR-Tools VRP solver.
    
    Args:
        db: MongoDB database instance
        request_data: {
            "date": "2024-01-15",
            "num_buses": 5,
            "bus_capacities": [40, 40, 35, 35, 30]
        }
    
    Returns:
        {
            "success": true,
            "routes": [
                {
                    "bus_id": "bus1",
                    "driver_id": "driver1",
                    "stops": [...],
                    "total_distance": 12.5,
                    "estimated_time": 45
                },
                ...
            ],
            "total_distance": 45.2,
            "optimization_time": 2.3
        }
    """
    try:
        date = request_data.get('date', datetime.now().strftime('%Y-%m-%d'))
        num_buses = request_data.get('num_buses', 5)
        bus_capacities = request_data.get('bus_capacities', [40] * num_buses)
        
        # Load student dataset for pickup locations
        student_df = load_student_dataset()
        
        # Create location list: depot (first) + all pickup stops
        depot_lat, depot_lon = 32.935, 72.861  # University coordinates
        
        locations = [(depot_lat, depot_lon)]
        stop_ids = ['depot']
        stop_demands = [0]  # Depot has no demand
        stop_names = ['University of Chakwal']
        
        if student_df is not None and not student_df.empty:
            # Use dataset to get unique pickup stops with student counts
            stop_groups = student_df.groupby(['pickup_stop', 'stop_lat', 'stop_lng']).size().reset_index(name='student_count')
            
            for _, row in stop_groups.iterrows():
                stop_name = normalize_stop_name(row['pickup_stop'])
                stop_lat = row['stop_lat']
                stop_lng = row['stop_lng']

                if stop_name == KHEWAL_MAIN_STOP['name']:
                    stop_lat = KHEWAL_MAIN_STOP['lat']
                    stop_lng = KHEWAL_MAIN_STOP['lng']

                locations.append((stop_lat, stop_lng))
                stop_ids.append(stop_name)
                stop_demands.append(row['student_count'])
                stop_names.append(stop_name)
        else:
            # Fallback to database if dataset not available
            stops_collection = db['routestops']
            stops_cursor = stops_collection.find({})
            stops = list(stops_cursor)
            
            if not stops:
                return {
                    'success': False,
                    'error': 'No bus stops found in database or dataset'
                }
            
            for stop in stops:
                students_at_stop = db['students'].count_documents({
                    'routeId': stop.get('routeId'),
                    'stopId': stop.get('_id')
                })
                
                if students_at_stop > 0:
                    stop_name = normalize_stop_name(stop.get('name', 'Unknown'))
                    stop_lat = stop.get('latitude')
                    stop_lng = stop.get('longitude')

                    if stop_name == KHEWAL_MAIN_STOP['name']:
                        stop_lat = KHEWAL_MAIN_STOP['lat']
                        stop_lng = KHEWAL_MAIN_STOP['lng']

                    locations.append((stop_lat, stop_lng))
                    stop_ids.append(str(stop.get('_id')))
                    stop_demands.append(students_at_stop)
                    stop_names.append(stop_name)
        
        if len(locations) < 2:
            return {
                'success': False,
                'error': 'No active stops found'
            }
        
        # Create distance matrix
        distance_matrix = create_distance_matrix(locations)
        
        # Create routing model
        manager = pywrapcp.RoutingIndexManager(
            len(distance_matrix),
            num_buses,
            0  # Depot is at index 0
        )
        
        routing = pywrapcp.RoutingModel(manager)
        
        # Create and register transit callback
        def distance_callback(from_index, to_index):
            from_node = manager.IndexToNode(from_index)
            to_node = manager.IndexToNode(to_index)
            return distance_matrix[from_node][to_node]
        
        transit_callback_index = routing.RegisterTransitCallback(distance_callback)
        routing.SetArcCostEvaluatorOfAllVehicles(transit_callback_index)
        
        # Add capacity constraint
        def demand_callback(from_index, to_index):
            from_node = manager.IndexToNode(from_index)
            return stop_demands[from_node]
        
        demand_callback_index = routing.RegisterUnaryTransitCallback(demand_callback)
        
        routing.AddDimensionWithVehicleCapacity(
            demand_callback_index,
            0,  # null capacity slack
            bus_capacities,  # vehicle maximum capacities
            True,  # start cumul to zero
            'Capacity'
        )
        
        # Set search parameters
        search_parameters = pywrapcp.DefaultRoutingSearchParameters()
        search_parameters.first_solution_strategy = (
            routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
        )
        search_parameters.local_search_metaheuristic = (
            routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
        )
        search_parameters.time_limit.seconds = 30  # 30 second time limit
        
        # Solve the problem
        start_time = datetime.now()
        solution = routing.SolveWithParameters(search_parameters)
        optimization_time = (datetime.now() - start_time).total_seconds()
        
        if not solution:
            return {
                'success': False,
                'error': 'No solution found within time limit'
            }
        
        # Extract routes from solution
        routes = []
        total_distance = 0
        
        for vehicle_id in range(num_buses):
            index = routing.Start(vehicle_id)
            route_stops = []
            route_distance = 0
            
            while not routing.IsEnd(index):
                node_index = manager.IndexToNode(index)
                if node_index > 0:  # Skip depot
                    route_stops.append({
                        'stop_id': stop_ids[node_index],
                        'stop_name': stop_names[node_index] if node_index < len(stop_names) else 'Unknown',
                        'lat': locations[node_index][0],
                        'lon': locations[node_index][1],
                        'demand': stop_demands[node_index]
                    })
                
                previous_index = index
                index = solution.Value(routing.NextVar(index))
                route_distance += routing.GetArcCostForVehicle(previous_index, index, vehicle_id)
            
            if route_stops:
                # Estimate time (assuming 30 km/h average speed in city)
                estimated_time = (route_distance / 1000) / 30 * 60  # minutes
                
                routes.append({
                    'bus_id': f'BUS-{vehicle_id + 1:03d}',
                    'bus_code': f'BUS-{vehicle_id + 1:03d}',
                    'driver_id': None,
                    'stops': route_stops,
                    'total_distance': round(route_distance / 1000, 2),  # km
                    'estimated_time': round(estimated_time, 2),  # minutes
                    'date': date
                })
                
                total_distance += route_distance / 1000
        
        # Store optimized routes in database
        optimized_routes_collection = db['optimizedroutes']
        result = optimized_routes_collection.insert_one({
            'date': date,
            'routes': routes,
            'total_distance': total_distance,
            'optimization_time': optimization_time,
            'createdAt': datetime.now()
        })
        
        return {
            'success': True,
            'routes': routes,
            'total_distance': round(total_distance, 2),
            'optimization_time': round(optimization_time, 2),
            'optimization_id': str(result.inserted_id)
        }
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return {
            'success': False,
            'error': str(e)
        }
