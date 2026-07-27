import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useLocalSearchParams } from 'expo-router/build/hooks';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getServerBaseUrl } from '../services/api/networkConfig';
import ProfileHeader from '../components/ProfileHeader';
import { normalizeStopName } from './constants/khewalStops';

interface RouteStop {
  _id: string;
  seq: number;
  stopName: string;
  plannedTime: string;
  location?: {
    coordinates: [number, number];
  };
}

export default function RouteStops() {
  const router = useRouter();
  const { routeId, routeName } = useLocalSearchParams<{ routeId: string; routeName: string }>();
  const [stops, setStops] = useState<RouteStop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRouteStops();
  }, [routeId]);

  const fetchRouteStops = async () => {
    if (!routeId) {
      setError('No route ID provided');
      setLoading(false);
      return;
    }

    try {
      const token = await AsyncStorage.getItem('token');
      const SERVER_BASE_URL = getServerBaseUrl();
      
      const response = await fetch(
        `${SERVER_BASE_URL}/api/mobile/route-stops/${routeId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (data.success && data.stops) {
        setStops(
          data.stops
            .map((stop: RouteStop) => ({ ...stop, stopName: normalizeStopName(stop.stopName) }))
            .sort((a: RouteStop, b: RouteStop) => a.seq - b.seq)
        );
      } else {
        setError('No stops found for this route');
      }
    } catch (err) {
      console.error('Error fetching route stops:', err);
      setError('Failed to load route stops');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ProfileHeader title="Route Stops" showBackButton />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Loading stops...</Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <ProfileHeader title="Route Stops" showBackButton />
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={48} color="#ef4444" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchRouteStops}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ProfileHeader title="Route Stops" showBackButton />
      
      <View style={styles.routeHeader}>
        <MaterialIcons name="route" size={32} color="#2563eb" />
        <View style={styles.routeInfo}>
          <Text style={styles.routeName}>{routeName || 'Your Route'}</Text>
          <Text style={styles.stopCount}>{stops.length} stops</Text>
        </View>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {stops.map((stop, index) => (
          <View key={stop._id} style={styles.stopCard}>
            <View style={styles.stopNumber}>
              <Text style={styles.stopNumberText}>{stop.seq}</Text>
            </View>
            
            <View style={styles.stopDetails}>
              <Text style={styles.stopName}>{stop.stopName}</Text>
              {stop.plannedTime && (
                <View style={styles.timeRow}>
                  <Ionicons name="time-outline" size={14} color="#64748b" />
                  <Text style={styles.plannedTime}>ETA: {stop.plannedTime}</Text>
                </View>
              )}
            </View>

            {index < stops.length - 1 && (
              <View style={styles.connector}>
                <View style={styles.connectorLine} />
              </View>
            )}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#64748b',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    marginTop: 12,
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    backgroundColor: '#2563eb',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  routeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 16,
    margin: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  routeInfo: {
    marginLeft: 12,
  },
  routeName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
  },
  stopCount: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 2,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 12,
    paddingBottom: 24,
  },
  stopCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  stopNumber: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stopNumberText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '700',
  },
  stopDetails: {
    flex: 1,
  },
  stopName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  plannedTime: {
    fontSize: 13,
    color: '#64748b',
    marginLeft: 4,
  },
  connector: {
    position: 'absolute',
    left: 34,
    top: 52,
    bottom: -20,
    width: 2,
    alignItems: 'center',
  },
  connectorLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#cbd5e1',
  },
});
