import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import type { User } from '../services/api/authApi';
import { useAuth } from '../services/context/AuthContext';
import { useRealtime } from '../services/hooks/useRealtime';
import { socketService } from '../services/api/socket';
import { driverApi } from '../services/api/driverApi';
import { SERVER_BASE_URL } from '../services/api/networkConfig';
import StudentLocationMap from './StudentLocationMap';
import DriverQRScanner from './DriverQRScanner';
import BusMap from './BusMap';
import BPMScreen from './BPMScreen';
import ProfileHeader from '../components/ProfileHeader';

interface DriverDashboardProps {
  user?: User;
  onLogout?: () => void;
}

export default function DriverDashboard({ user, onLogout }: DriverDashboardProps) {
  const router = useRouter();
  const { user: authUser, logout } = useAuth();
  const currentUser = authUser || user;
  const [activeTab, setActiveTab] = useState<'locations' | 'scanner' | 'bpm' | 'schedule' | 'profile'>('locations');
  const { isConnected, assignments } = useRealtime();
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [trackingInterval, setTrackingInterval] = useState<ReturnType<typeof setInterval> | null>(null);
  const [maintenanceAlerts, setMaintenanceAlerts] = useState<any[]>([]);
  const [optimizedRouteInfo, setOptimizedRouteInfo] = useState<any>(null);
  const [apiAssignment, setApiAssignment] = useState<any>(null);
  const [attendanceMarked, setAttendanceMarked] = useState(false);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [tripStarted, setTripStarted] = useState(false);
  const [tripEnded, setTripEnded] = useState(false);
  const [tripLoading, setTripLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Get driver's assigned bus from assignments (prioritize API assignment)
  const assignedBus = apiAssignment || assignments.find((a: any) => a.driverId?._id === currentUser?.id);
  
  // Debug logging
  console.log('[DriverDashboard] Current user:', currentUser?.id, currentUser?.name);
  console.log('[DriverDashboard] API Assignment:', apiAssignment);
  console.log('[DriverDashboard] All assignments:', assignments);
  console.log('[DriverDashboard] Assigned bus:', assignedBus);
  console.log('[DriverDashboard] Assignment check:', assignments.map(a => ({ 
    driverId: a.driverId?._id, 
    busId: a.busId?._id, 
    routeId: a.routeId?._id 
  })));

  // Fetch driver assignment directly from API
  useEffect(() => {
    const fetchAssignment = async () => {
      try {
        console.log('[DriverDashboard] Fetching assignment from API...');
        const response = await driverApi.getAssignment();
        console.log('[DriverDashboard] API response:', response);

        if (response.success && response.assignment) {
          console.log('[DriverDashboard] Assignment found:', response.assignment);
          setApiAssignment(response.assignment);
        } else {
          setApiAssignment(null);
        }
      } catch (error) {
        console.error('[DriverDashboard] Error fetching assignment:', error);
        setApiAssignment(null);
      }
    };

    if (currentUser?.id) {
      fetchAssignment();
    }
  }, [currentUser?.id]);

  // Listen for assignment changes via socket
  useEffect(() => {
    socketService.onDriverAssigned((data) => {
      console.log('[DriverDashboard] Driver assigned via socket:', data);
      if (data.driverId?._id === currentUser?.id || data.driverId === currentUser?.id) {
        setApiAssignment(data);
      }
    });

    socketService.onDriverUnassigned((data) => {
      console.log('[DriverDashboard] Driver unassigned via socket:', data);
      setApiAssignment(null);
    });

    return () => {
      socketService.off('driver:assigned');
      socketService.off('driver:unassigned');
    };
  }, [currentUser?.id]);

  // Refresh all data
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      // Refresh assignment
      const response = await driverApi.getAssignment();
      if (response.success && response.assignment) {
        setApiAssignment(response.assignment);
      } else {
        setApiAssignment(null);
      }

      // Refresh attendance status
      const token = await AsyncStorage.getItem('token');
      const attendanceResponse = await fetch(`${SERVER_BASE_URL}/api/driver-attendance/today`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });
      if (attendanceResponse.ok) {
        const attendanceData = await attendanceResponse.json();
        setAttendanceMarked(attendanceData.marked || false);
      } else {
        setAttendanceMarked(false);
      }

      // Refresh trip status
      const tripResponse = await fetch(`${SERVER_BASE_URL}/api/driver-attendance/trip/status`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });
      if (tripResponse.ok) {
        const tripData = await tripResponse.json();
        setTripStarted(tripData.tripStarted || false);
        setTripEnded(tripData.tripEnded || false);
      }

      console.log('[DriverDashboard] All data refreshed');
    } catch (error) {
      console.error('[DriverDashboard] Error refreshing data:', error);
    } finally {
      setRefreshing(false);
    }
  }, [currentUser?.id]);

  // Check if attendance is already marked for today
  useEffect(() => {
    // Reset attendance state when user changes
    setAttendanceMarked(false);
    setTripStarted(false);
    setTripEnded(false);

    const checkAttendance = async () => {
      try {
        const token = await AsyncStorage.getItem('token');

        const response = await fetch(`${SERVER_BASE_URL}/api/driver-attendance/today`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
        });

        const data = await response.json();
        if (response.ok) {
          setAttendanceMarked(data.marked);
          if (data.attendance) {
            setTripStarted(!!data.attendance.tripStartAt);
            setTripEnded(!!data.attendance.tripEndAt);
          }
        }
      } catch (error) {
        console.error('[DriverDashboard] Error checking attendance:', error);
      }
    };

    if (currentUser?.id) {
      checkAttendance();
    }
  }, [currentUser?.id]);

  // Mark attendance for today
  const markAttendance = async () => {
    try {
      setAttendanceLoading(true);
      const token = await AsyncStorage.getItem('token');

      const response = await fetch(`${SERVER_BASE_URL}/api/driver-attendance/mark`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setAttendanceMarked(true);
        setTripStarted(false);
        setTripEnded(false);
        Alert.alert('Success', 'Attendance marked successfully for today');
      } else {
        Alert.alert('Error', data.message || 'Failed to mark attendance');
      }
    } catch (error) {
      console.error('[DriverDashboard] Error marking attendance:', error);
      Alert.alert('Error', 'Failed to mark attendance. Please check your connection.');
    } finally {
      setAttendanceLoading(false);
    }
  };

  // Start trip
  const startTrip = async () => {
    try {
      setTripLoading(true);
      const token = await AsyncStorage.getItem('token');

      const response = await fetch(`${SERVER_BASE_URL}/api/driver-attendance/start-trip`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setTripStarted(true);
        Alert.alert('Success', 'Trip started successfully');
      } else {
        Alert.alert('Error', data.message || 'Failed to start trip');
      }
    } catch (error) {
      console.error('[DriverDashboard] Error starting trip:', error);
      Alert.alert('Error', 'Failed to start trip. Please check your connection.');
    } finally {
      setTripLoading(false);
    }
  };

  // End trip
  const endTrip = async () => {
    try {
      setTripLoading(true);
      const token = await AsyncStorage.getItem('token');

      const response = await fetch(`${SERVER_BASE_URL}/api/driver-attendance/end-trip`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setTripEnded(true);
        // Stop location tracking when trip ends
        stopLocationTracking();
        Alert.alert('Success', 'Trip ended successfully');
      } else {
        Alert.alert('Error', data.message || 'Failed to end trip');
      }
    } catch (error) {
      console.error('[DriverDashboard] Error ending trip:', error);
      Alert.alert('Error', 'Failed to end trip. Please check your connection.');
    } finally {
      setTripLoading(false);
    }
  };

  // Start location tracking
  const startLocationTracking = useCallback(async () => {
    if (!assignedBus || !isConnected) {
      console.log('[Location] Cannot start tracking - assignedBus:', !!assignedBus, 'isConnected:', isConnected);
      return;
    }

    try {
      // Check if location services are enabled
      const enabled = await Location.hasServicesEnabledAsync();
      if (!enabled) {
        Alert.alert('Location Services', 'Please enable location services in your device settings');
        return;
      }

      console.log('[Location] Requesting location permission...');
      // Request location permissions
      const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
      if (foregroundStatus !== 'granted') {
        Alert.alert('Permission denied', 'Location permission is required for tracking');
        return;
      }
      console.log('[Location] Foreground permission granted:', foregroundStatus);
      
      // Request background permission for when app is in background
      const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
      console.log('[Location] Background permission:', backgroundStatus);

      setIsTracking(true);
      
      // Try to get initial location immediately
      try {
        const initialLocation = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        console.log('[Location] Initial location:', initialLocation.coords.latitude, initialLocation.coords.longitude);
        setCurrentLocation({ 
          lat: initialLocation.coords.latitude, 
          lng: initialLocation.coords.longitude 
        });
      } catch (initErr) {
        console.warn('[Location] Could not get initial location:', initErr);
      }
      
      const interval = setInterval(async () => {
        try {
          // Get current position with high accuracy
          const location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
            timeInterval: 1000,
            distanceInterval: 0,
          });

          const lat = location.coords.latitude;
          const lng = location.coords.longitude;

          console.log('[Location] Got GPS:', lat, lng);
          setCurrentLocation({ lat, lng });

          // Send location update via API
          const token = await AsyncStorage.getItem('token');
          const busId = assignedBus.busId?._id || assignedBus.busId;
          console.log('[Location] Sending to API - busId:', busId);

          const response = await fetch(`${SERVER_BASE_URL}/api/mobile/driver/location`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({
              busId,
              location: {
                latitude: lat,
                longitude: lng,
              },
              speedKph: location.coords.speed || 0,
              heading: location.coords.heading || 0,
              fuelLevelPct: 100,
              odometerKm: 0,
            }),
          });

          const result = await response.json();
          console.log('[Location] API response:', result);
          console.log('[Location] Location update sent to backend:', { lat, lng, busId });
        } catch (err) {
          // Handle location errors gracefully - this is expected on emulators or when GPS is weak
          const errorMsg = err?.message || String(err);
          if (errorMsg.includes('unavailable') || errorMsg.includes('location services')) {
            console.warn('[Location] Location temporarily unavailable - will retry on next interval');
            console.warn('[Location] Tip: Make sure you are outdoors or near a window for better GPS signal');
          } else {
            console.error('[Location] Error sending location:', err);
          }
          // Don't stop tracking on individual errors - retry on next interval
        }
      }, 5000); // Update every 5 seconds

      setTrackingInterval(interval);
    } catch (err) {
      console.error('[Location] Error starting location tracking:', err);
      Alert.alert('Error', 'Failed to start location tracking. Please check your location settings.');
    }
  }, [assignedBus, isConnected]);

  // Stop location tracking
  const stopLocationTracking = useCallback(() => {
    setIsTracking(false);
    if (trackingInterval) {
      clearInterval(trackingInterval);
      setTrackingInterval(null);
    }
  }, [trackingInterval]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (trackingInterval) {
        clearInterval(trackingInterval);
      }
    };
  }, [trackingInterval]);

  // Listen for route empty notifications
  useEffect(() => {
    socketService.onRouteEmpty((data) => {
      Alert.alert(
        'Route Update',
        `Route ${data?.routeId || ''} has no passengers today. You may skip this route.`
      );
    });

    return () => {
      socketService.off('route:empty');
    };
  }, []);

  useEffect(() => {
    socketService.onMaintenanceAlerts((data) => {
      setMaintenanceAlerts(Array.isArray(data) ? data : []);
    });
    socketService.onRouteOptimized((data) => {
      setOptimizedRouteInfo(data);
    });
    return () => {
      socketService.off('maintenance:alerts');
      socketService.off('route:optimized');
    };
  }, []);

  if (!currentUser) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' }}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={{ marginTop: 16, color: '#64748b' }}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Profile Header */}
      <ProfileHeader
        userType="driver"
        userName={currentUser.name}
        userEmail={currentUser.email}
        onLogout={async () => {
          await logout();
          onLogout?.();
          router.replace('/');
        }}
      />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Driver Dashboard</Text>
        <Text style={styles.headerSubtitle}>Welcome, {currentUser.name}</Text>
      </View>

      {/* Connection Status */}
      <View style={[styles.connectionBar, { backgroundColor: isConnected ? '#dcfce7' : '#fee2e2' }]}>
        <Text style={[styles.connectionText, { color: isConnected ? '#166534' : '#991b1b' }]}>
          {isConnected ? '📡 Connected - Real-time updates active' : '⚠️ Offline - Retrying connection...'}
        </Text>
      </View>

      {/* Attendance Button */}
      <View style={styles.attendanceContainer}>
        {attendanceMarked ? (
          <View style={[styles.attendanceButton, styles.attendanceMarked]}>
            <Ionicons name="checkmark-circle" size={24} color="#16a34a" />
            <Text style={styles.attendanceTextMarked}>Attendance Marked for Today</Text>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.attendanceButton, attendanceLoading && styles.attendanceDisabled]}
            onPress={markAttendance}
            disabled={attendanceLoading}
          >
            {attendanceLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <Ionicons name="calendar" size={24} color="white" />
                <Text style={styles.attendanceText}>Mark Attendance</Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>

      {/* Trip Control Buttons */}
      {attendanceMarked && (
        <View style={styles.tripContainer}>
          {!tripStarted && !tripEnded ? (
            <TouchableOpacity
              style={[styles.tripButton, tripLoading && styles.tripDisabled]}
              onPress={startTrip}
              disabled={tripLoading}
            >
              {tripLoading ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Ionicons name="play-circle" size={24} color="white" />
                  <Text style={styles.tripText}>Start Trip</Text>
                </>
              )}
            </TouchableOpacity>
          ) : tripStarted && !tripEnded ? (
            <TouchableOpacity
              style={[styles.tripButton, styles.tripButtonEnd, tripLoading && styles.tripDisabled]}
              onPress={endTrip}
              disabled={tripLoading}
            >
              {tripLoading ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Ionicons name="stop-circle" size={24} color="white" />
                  <Text style={styles.tripText}>End Trip</Text>
                </>
              )}
            </TouchableOpacity>
          ) : (
            <View style={[styles.tripButton, styles.tripCompleted]}>
              <Ionicons name="checkmark-circle" size={24} color="#16a34a" />
              <Text style={styles.tripTextCompleted}>Trip Completed</Text>
            </View>
          )}
        </View>
      )}

      {/* Content */}
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#22c55e"
            colors={['#22c55e']}
          />
        }
      >
        {activeTab === 'locations' && (
          <>
            {/* Assignment Panel - Shows admin-allotted route and bus */}
            <View style={styles.assignmentPanel}>
              <Text style={styles.assignmentTitle}>🚌 Your Assignment</Text>
              
              {assignedBus ? (
                <View style={styles.assignmentCard}>
                  <View style={styles.assignmentHeader}>
                    <View style={styles.busIconContainer}>
                      <MaterialIcons name="directions_bus" size={32} color="#2563eb" />
                    </View>
                    <View style={styles.assignmentDetails}>
                      <Text style={styles.busNumber}>{assignedBus.busId?.code || assignedBus.busId?.numberPlate || 'Unknown Bus'}</Text>
                      <Text style={styles.routeName}>{assignedBus.routeId?.name || assignedBus.routeId?.code || 'Unknown Route'}</Text>
                    </View>
                    <View style={styles.assignmentStatus}>
                      <Text style={styles.statusText}>Active</Text>
                    </View>
                  </View>
                  
                  <View style={styles.assignmentInfoGrid}>
                    <View style={styles.infoItem}>
                      <Ionicons name="map" size={16} color="#64748b" />
                      <Text style={styles.infoLabel}>Route ID:</Text>
                      <Text style={styles.infoValue}>{assignedBus.routeId?._id || 'N/A'}</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <Ionicons name="time" size={16} color="#64748b" />
                      <Text style={styles.infoLabel}>Shift:</Text>
                      <Text style={styles.infoValue}>{assignedBus.shift || 'Morning'}</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <Ionicons name="calendar" size={16} color="#64748b" />
                      <Text style={styles.infoLabel}>Assigned:</Text>
                      <Text style={styles.infoValue}>Today</Text>
                    </View>
                  </View>
                  
                  <TouchableOpacity 
                    style={styles.viewRouteButton}
                    onPress={() => router.push('/routes')}
                  >
                    <Text style={styles.viewRouteButtonText}>View Route Details</Text>
                    <Ionicons name="arrow-forward" size={16} color="#2563eb" />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.noAssignmentCard}>
                  <Ionicons name="alert-circle" size={48} color="#f59e0b" />
                  <Text style={styles.noAssignmentTitle}>No Assignment Found</Text>
                  <Text style={styles.noAssignmentText}>
                    You haven't been assigned a route or bus yet. Please contact the admin for assignment.
                  </Text>
                  <TouchableOpacity 
                    style={styles.contactAdminButton}
                    onPress={() => router.push('/profile')}
                  >
                    <Text style={styles.contactAdminButtonText}>Contact Admin</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Location Tracking Panel */}
            <View style={styles.trackingPanel}>
              <Text style={styles.trackingTitle}>Location Tracking</Text>

              {assignedBus ? (
                <>
                  {currentLocation && (
                    <Text style={styles.locationInfo}>
                      Current: {currentLocation.lat.toFixed(4)}, {currentLocation.lng.toFixed(4)}
                    </Text>
                  )}

                  <View style={styles.trackingButtons}>
                    <TouchableOpacity
                      style={[styles.trackButton, isTracking && styles.trackButtonActive]}
                      onPress={isTracking ? stopLocationTracking : startLocationTracking}
                    >
                      <Text style={styles.trackButtonText}>
                        {isTracking ? '⏹ Stop Tracking' : '▶ Start Tracking'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {isTracking && (
                    <View style={styles.trackingIndicator}>
                      <ActivityIndicator size="small" color="#22c55e" />
                      <Text style={styles.trackingText}>Sending location every 5s...</Text>
                    </View>
                  )}
                </>
              ) : (
                <Text style={styles.trackingNoAssignmentText}>
                  Start tracking after receiving assignment from admin.
                </Text>
              )}
            </View>

            <View style={styles.trackingPanel}>
              <Text style={styles.trackingTitle}>AI Route & Maintenance Updates</Text>
              <Text style={styles.assignmentInfo}>
                Active maintenance alerts: {maintenanceAlerts.length}
              </Text>
              <Text style={styles.assignmentInfo}>
                Latest optimized route ETA: {optimizedRouteInfo?.estimatedTotalMinutes || '-'} min
              </Text>
              <Text style={styles.assignmentInfo}>
                Traffic provider: {optimizedRouteInfo?.trafficProvider || 'fallback'}
              </Text>
            </View>

            <BusMap height={300} />
            <StudentLocationMap />
          </>
        )}
        {activeTab === 'scanner' && (
          <DriverQRScanner />
        )}
        {activeTab === 'bpm' && (
          <BPMScreen />
        )}
        {activeTab === 'schedule' && (
          <View style={styles.placeholder}>
            <Ionicons name="calendar" size={48} color="#94a3b8" />
            <Text style={styles.placeholderText}>Schedule View</Text>
            <Text style={styles.placeholderSubtext}>Manage your driving schedule</Text>
          </View>
        )}
        {activeTab === 'profile' && (
          <View style={styles.placeholder}>
            <Ionicons name="person" size={48} color="#94a3b8" />
            <Text style={styles.placeholderText}>Driver Profile</Text>
            <View style={{ marginTop: 20, alignItems: 'center' }}>
              <Text style={{ color: '#475569', marginBottom: 8 }}>Welcome, {currentUser.name}</Text>
              <Text style={{ color: '#94a3b8', fontSize: 12 }}>{currentUser.email}</Text>
            </View>
            <TouchableOpacity 
              onPress={async () => {
                await logout();
                onLogout?.();
                router.replace('/');
              }} 
              style={styles.logoutButton}
            >
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={[styles.navButton, activeTab === 'locations' && styles.activeNav]}
          onPress={() => setActiveTab('locations')}
        >
          <Ionicons name="location" size={24} color={activeTab === 'locations' ? '#2563eb' : '#94a3b8'} />
          <Text style={[styles.navLabel, { color: activeTab === 'locations' ? '#2563eb' : '#94a3b8' }]}>
            Locations
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navButton, activeTab === 'scanner' && styles.activeNav]}
          onPress={() => setActiveTab('scanner')}
        >
          <Ionicons name="qr-code-outline" size={24} color={activeTab === 'scanner' ? '#2563eb' : '#94a3b8'} />
          <Text style={[styles.navLabel, { color: activeTab === 'scanner' ? '#2563eb' : '#94a3b8' }]}>
            Scanner
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navButton, activeTab === 'bpm' && styles.activeNav]}
          onPress={() => setActiveTab('bpm')}
        >
          <MaterialIcons name="build" size={24} color={activeTab === 'bpm' ? '#2563eb' : '#94a3b8'} />
          <Text style={[styles.navLabel, { color: activeTab === 'bpm' ? '#2563eb' : '#94a3b8' }]}>
            BPM
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navButton, activeTab === 'schedule' && styles.activeNav]}
          onPress={() => setActiveTab('schedule')}
        >
          <MaterialIcons name="schedule" size={24} color={activeTab === 'schedule' ? '#2563eb' : '#94a3b8'} />
          <Text style={[styles.navLabel, { color: activeTab === 'schedule' ? '#2563eb' : '#94a3b8' }]}>
            Schedule
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navButton, activeTab === 'profile' && styles.activeNav]}
          onPress={() => setActiveTab('profile')}
        >
          <Ionicons name="person" size={24} color={activeTab === 'profile' ? '#2563eb' : '#94a3b8'} />
          <Text style={[styles.navLabel, { color: activeTab === 'profile' ? '#2563eb' : '#94a3b8' }]}>
            Profile
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f1f5f9',
  },
  header: {
    backgroundColor: '#2563eb',
    paddingVertical: 16,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  headerTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    paddingTop: 20,
  },
  headerSubtitle: {
    color: '#dbeafe',
    fontSize: 14,
    marginTop: 4,
  },
  connectionBar: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  connectionText: {
    fontSize: 12,
    fontWeight: '500',
  },
  attendanceContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  attendanceButton: {
    backgroundColor: '#2563eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  attendanceMarked: {
    backgroundColor: '#dcfce7',
    borderWidth: 2,
    borderColor: '#16a34a',
  },
  attendanceDisabled: {
    backgroundColor: '#94a3b8',
  },
  attendanceText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  attendanceTextMarked: {
    color: '#16a34a',
    fontSize: 16,
    fontWeight: '600',
  },
  tripContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  tripButton: {
    backgroundColor: '#22c55e',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    shadowColor: '#22c55e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  tripButtonEnd: {
    backgroundColor: '#ef4444',
    shadowColor: '#ef4444',
  },
  tripCompleted: {
    backgroundColor: '#dcfce7',
    borderWidth: 2,
    borderColor: '#16a34a',
  },
  tripDisabled: {
    backgroundColor: '#94a3b8',
  },
  tripText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  tripTextCompleted: {
    color: '#16a34a',
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  assignmentPanel: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  assignmentTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 12,
  },
  assignmentCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#2563eb',
  },
  assignmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  busIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  assignmentDetails: {
    flex: 1,
  },
  busNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  routeName: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 2,
  },
  assignmentStatus: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#166534',
  },
  assignmentInfoGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  infoItem: {
    flex: 1,
    backgroundColor: 'white',
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 4,
  },
  infoValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginTop: 2,
  },
  viewRouteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563eb',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  viewRouteButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  noAssignmentCard: {
    backgroundColor: '#fef3c7',
    borderRadius: 8,
    padding: 20,
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
  },
  noAssignmentTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#92400e',
    marginTop: 12,
  },
  noAssignmentText: {
    fontSize: 14,
    color: '#78350f',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  contactAdminButton: {
    backgroundColor: '#f59e0b',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  contactAdminButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  trackingPanel: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  trackingTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 12,
  },
  assignmentInfo: {
    fontSize: 14,
    color: '#475569',
    marginBottom: 4,
  },
  locationInfo: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 8,
    fontFamily: 'monospace',
  },
  trackingButtons: {
    marginTop: 12,
  },
  trackButton: {
    backgroundColor: '#22c55e',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
  trackButtonActive: {
    backgroundColor: '#ef4444',
  },
  trackButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  trackingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    gap: 8,
  },
  trackingText: {
    fontSize: 12,
    color: '#22c55e',
  },
  trackingNoAssignmentText: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  placeholderText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#475569',
    marginTop: 16,
  },
  placeholderSubtext: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 8,
  },
  logoutButton: {
    marginTop: 24,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#ef4444',
    borderRadius: 8,
  },
  logoutText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingBottom: Platform.OS === 'ios' ? 30 : 20,
  },
  navButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  activeNav: {
    // Additional styling for active nav if needed
  },
  navLabel: {
    fontSize: 12,
    marginTop: 4,
  },
});