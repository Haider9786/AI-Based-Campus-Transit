import { Ionicons } from "@expo/vector-icons";
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState, useCallback } from "react";
import { ActivityIndicator, Alert, Platform, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import type { User } from '../services/api/authApi';
import { useAuth } from '../services/context/AuthContext';
import { useRealtime } from '../services/hooks/useRealtime';
import { socketService } from '../services/api/socket';
import { driverApi, type DriverProfile, type SupportInfo, type DriverNotification, type DriverAccountSecurity } from '../services/api/driverApi';
import {
  DriverNotificationsPanel,
  DriverPrivacyPanel,
  DriverSupportPanel,
} from '../components/driver/DriverProfileMenuPanels';
import { SERVER_BASE_URL } from '../services/api/networkConfig';
import BusMap from "./BusMap";
import DriverQRScanner from "./DriverQRScanner";
import BPMScreen from "./BPMScreen";
import StudentLocationMap from "./StudentLocationMap";
import ProfileHeader from '../components/ProfileHeader';
import { Colors, Spacing, BorderRadius, Typography, Shadows } from "./constants/design";

interface DriverDashboardProps {
  user?: User;
  onLogout?: () => void;
}

function formatDate(value?: string | null) {
  if (!value) return 'Not available';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString();
}

function formatValue(value?: string | number | boolean | null) {
  if (value === null || value === undefined || value === '') return 'Not available';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

function formatDateTime(value?: string | null) {
  if (!value) return 'Not available';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString();
}

function capitalize(value?: string | null) {
  if (!value) return 'Not available';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default function DriverDashboard({ user, onLogout }: DriverDashboardProps) {
  const router = useRouter();
  const { user: authUser, logout } = useAuth();
  const currentUser = authUser || user;
  const [activeTab, setActiveTab] = useState<'locations' | 'scanner' | 'bpm' | 'schedule' | 'profile'>('locations');
  const { isConnected, students } = useRealtime();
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

  // Dynamic data states
  const [driverStats, setDriverStats] = useState<any>(null);
  const [driverSchedule, setDriverSchedule] = useState<any>(null);
  const [driverTrips, setDriverTrips] = useState<any>(null);
  const [driverDocuments, setDriverDocuments] = useState<any>(null);
  const [driverProfile, setDriverProfile] = useState<DriverProfile | null>(null);
  const [supportInfo, setSupportInfo] = useState<SupportInfo | null>(null);
  const [driverNotifications, setDriverNotifications] = useState<DriverNotification[]>([]);
  const [notificationUnreadCount, setNotificationUnreadCount] = useState(0);
  const [accountSecurity, setAccountSecurity] = useState<DriverAccountSecurity | null>(null);
  const [openProfileSection, setOpenProfileSection] = useState<'notifications' | 'privacy' | 'support' | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [loadingTrips, setLoadingTrips] = useState(false);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [loadingSecurity, setLoadingSecurity] = useState(false);
  const [loadingSupport, setLoadingSupport] = useState(false);

  // Get driver's assigned bus from API only (properly filtered by server)
  const assignedBus = apiAssignment;
  
  // Debug logging
  console.log('[DriverDashboard] Current user:', currentUser?.id, currentUser?.name);
  console.log('[DriverDashboard] API Assignment:', apiAssignment);
  console.log('[DriverDashboard] Assigned bus:', assignedBus);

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

  // Fetch driver stats
  const fetchDriverStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const response = await driverApi.getStats();
      if (response.success) {
        setDriverStats(response.stats);
      }
    } catch (error) {
      console.error('[DriverDashboard] Error fetching stats:', error);
    } finally {
      setLoadingStats(false);
    }
  }, []);

  // Fetch driver schedule
  const fetchDriverSchedule = useCallback(async () => {
    setLoadingSchedule(true);
    try {
      const response = await driverApi.getSchedule();
      if (response.success) {
        setDriverSchedule(response.schedule);
      }
    } catch (error) {
      console.error('[DriverDashboard] Error fetching schedule:', error);
    } finally {
      setLoadingSchedule(false);
    }
  }, []);

  // Fetch driver trips
  const fetchDriverTrips = useCallback(async () => {
    setLoadingTrips(true);
    try {
      const response = await driverApi.getTrips({ limit: 10 });
      if (response.success) {
        setDriverTrips(response);
      }
    } catch (error) {
      console.error('[DriverDashboard] Error fetching trips:', error);
    } finally {
      setLoadingTrips(false);
    }
  }, []);

  // Fetch driver documents
  const fetchDriverDocuments = useCallback(async () => {
    setLoadingDocs(true);
    try {
      const response = await driverApi.getDocuments();
      if (response.success) {
        setDriverDocuments(response.documents);
      }
    } catch (error) {
      console.error('[DriverDashboard] Error fetching documents:', error);
    } finally {
      setLoadingDocs(false);
    }
  }, []);

  const fetchDriverProfile = useCallback(async () => {
    setLoadingProfile(true);
    try {
      const response = await driverApi.getProfile();
      if (response.success) {
        setDriverProfile(response.driver);
      }
    } catch (error) {
      console.error('[DriverDashboard] Error fetching profile:', error);
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  const fetchSupportInfo = useCallback(async () => {
    setLoadingSupport(true);
    try {
      const response = await driverApi.getSupport();
      if (response.success) {
        setSupportInfo(response.support);
      }
    } catch (error) {
      console.error('[DriverDashboard] Error fetching support info:', error);
    } finally {
      setLoadingSupport(false);
    }
  }, []);

  const fetchDriverNotifications = useCallback(async () => {
    setLoadingNotifications(true);
    try {
      const response = await driverApi.getNotifications();
      if (response.success) {
        setDriverNotifications(response.notifications);
        setNotificationUnreadCount(response.unreadCount);
      }
    } catch (error) {
      console.error('[DriverDashboard] Error fetching notifications:', error);
    } finally {
      setLoadingNotifications(false);
    }
  }, []);

  const fetchAccountSecurity = useCallback(async () => {
    setLoadingSecurity(true);
    try {
      const response = await driverApi.getAccountSecurity();
      if (response.success) {
        setAccountSecurity(response.security);
      }
    } catch (error) {
      console.error('[DriverDashboard] Error fetching account security:', error);
    } finally {
      setLoadingSecurity(false);
    }
  }, []);

  const toggleProfileSection = (section: 'notifications' | 'privacy' | 'support') => {
    setOpenProfileSection((current) => (current === section ? null : section));
  };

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
      }

      // Refresh dynamic data
      await Promise.all([
        fetchDriverStats(),
        fetchDriverSchedule(),
        fetchDriverTrips(),
        fetchDriverDocuments(),
        fetchDriverProfile(),
        fetchSupportInfo(),
        fetchDriverNotifications(),
        fetchAccountSecurity(),
      ]);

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
        if (assignedBus && isConnected && !isTracking) {
          startLocationTracking();
        }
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

      // Enable driver tracking on backend
      const token = await AsyncStorage.getItem('token');
      const trackingResponse = await fetch(`${SERVER_BASE_URL}/api/mobile/driver/tracking/toggle`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ isTracking: true }),
      });
      
      if (trackingResponse.ok) {
        console.log('[Location] Driver tracking enabled on backend');
      } else {
        console.error('[Location] Failed to enable driver tracking');
      }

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
  const stopLocationTracking = useCallback(async () => {
    setIsTracking(false);
    if (trackingInterval) {
      clearInterval(trackingInterval);
      setTrackingInterval(null);
    }
    
    // Disable driver tracking on backend
    try {
      const token = await AsyncStorage.getItem('token');
      const trackingResponse = await fetch(`${SERVER_BASE_URL}/api/mobile/driver/tracking/toggle`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ isTracking: false }),
      });
      
      if (trackingResponse.ok) {
        console.log('[Location] Driver tracking disabled on backend');
      }
    } catch (err) {
      console.error('[Location] Failed to disable driver tracking:', err);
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

  // Initial data fetch
  useEffect(() => {
    if (currentUser?.id) {
      fetchDriverStats();
      fetchDriverSchedule();
      fetchDriverTrips();
      fetchDriverDocuments();
      fetchDriverProfile();
      fetchSupportInfo();
      fetchDriverNotifications();
      fetchAccountSecurity();
    }
  }, [currentUser?.id]);

  // Fetch data when tabs are focused
  useEffect(() => {
    if (activeTab === 'schedule' && !driverSchedule) {
      fetchDriverSchedule();
    }
    if (activeTab === 'profile' && !driverStats) {
      fetchDriverStats();
      fetchDriverDocuments();
      fetchDriverProfile();
      fetchSupportInfo();
      fetchDriverNotifications();
      fetchAccountSecurity();
    }
  }, [activeTab]);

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
                      <Text style={styles.infoValue}>{capitalize(driverProfile?.shift || assignedBus?.shift)}</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <Ionicons name="calendar" size={16} color="#64748b" />
                      <Text style={styles.infoLabel}>Assigned:</Text>
                      <Text style={styles.infoValue}>{formatDate(assignedBus?.effectiveFrom)}</Text>
                    </View>
                  </View>
                  
                  <TouchableOpacity 
                    style={styles.viewRouteButton}
                    onPress={() => router.push(
                      `/(driver)/route-details?routeId=${encodeURIComponent(String(assignedBus.routeId?._id || ''))}&routeName=${encodeURIComponent(String(assignedBus.routeId?.name || assignedBus.routeId?.code || 'Your Route'))}`
                    )}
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
                    onPress={() => router.push('/(driver)/contact-admin')}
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

            {/* Bus Map - Shows actual Google Maps with route and active students */}
            <View style={{ height: 550, marginVertical: 12 }}>
              <BusMap 
                height={550} 
                students={students} 
                assignedBusId={assignedBus?.busId?._id} 
                routeId={assignedBus?.routeId?._id} 
                showBuses={false} 
              />
            </View>

            <StudentLocationMap routeId={assignedBus?.routeId?._id} />
          </>
        )}
        {activeTab === 'scanner' && (
          <DriverQRScanner />
        )}
        {activeTab === 'bpm' && (
          <BPMScreen />
        )}
        {activeTab === 'schedule' && (
          <View style={styles.tabContent}>
            {loadingSchedule ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#2563eb" />
                <Text style={styles.loadingText}>Loading schedule...</Text>
              </View>
            ) : (
              <>
                {/* Today's Trip Card */}
                <View style={styles.scheduleCard}>
                  <View style={styles.scheduleHeader}>
                    <Ionicons name="today" size={24} color="#2563eb" />
                    <Text style={styles.scheduleTitle}>Today's Trip</Text>
                    <View style={styles.scheduleStatusBadge}>
                      <Text style={styles.scheduleStatusText}>
                        {driverSchedule?.today?.trip?.status === 'completed' ? 'Completed' :
                         driverSchedule?.today?.trip?.status === 'ongoing' ? 'Active' :
                         driverSchedule?.today?.hasTrip ? 'Scheduled' : 'No Trip'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.divider} />
                  <View style={styles.tripDetail}>
                    {driverSchedule?.today?.hasTrip ? (
                      <>
                        <View style={styles.tripRow}>
                          <MaterialIcons name="access-time" size={18} color="#64748b" />
                          <Text style={styles.tripLabel}>Shift:</Text>
                          <Text style={styles.tripValue}>
                            {capitalize(driverSchedule?.today?.trip?.shift || driverProfile?.shift)}
                          </Text>
                        </View>
                        <View style={styles.tripRow}>
                          <MaterialIcons name="access-time" size={18} color="#64748b" />
                          <Text style={styles.tripLabel}>Started:</Text>
                          <Text style={styles.tripValue}>
                            {formatDateTime(driverSchedule?.today?.trip?.startedAt || driverSchedule?.today?.trip?.scheduledStartTime)}
                          </Text>
                        </View>
                        <View style={styles.tripRow}>
                          <MaterialIcons name="access-time" size={18} color="#64748b" />
                          <Text style={styles.tripLabel}>Ended:</Text>
                          <Text style={styles.tripValue}>
                            {formatDateTime(driverSchedule?.today?.trip?.endedAt || driverSchedule?.today?.trip?.scheduledEndTime)}
                          </Text>
                        </View>
                        <View style={styles.tripRow}>
                          <MaterialIcons name="location-on" size={18} color="#64748b" />
                          <Text style={styles.tripLabel}>Route:</Text>
                          <Text style={styles.tripValue}>{driverSchedule?.route?.name || assignedBus?.routeId?.name || 'Not Assigned'}</Text>
                        </View>
                        <View style={styles.tripRow}>
                          <MaterialIcons name="people" size={18} color="#64748b" />
                          <Text style={styles.tripLabel}>Students:</Text>
                          <Text style={styles.tripValue}>
                            {driverSchedule?.today?.trip?.boardedCount || students?.length || 0} boarded / {students?.length || 0} assigned
                          </Text>
                        </View>
                      </>
                    ) : (
                      <Text style={styles.noDataText}>No trip scheduled for today</Text>
                    )}
                  </View>
                </View>

                {/* Weekly Schedule */}
                <View style={styles.scheduleCard}>
                  <View style={styles.scheduleHeader}>
                    <Ionicons name="calendar" size={24} color="#22c55e" />
                    <Text style={styles.scheduleTitle}>Weekly Schedule</Text>
                  </View>
                  <View style={styles.divider} />
                  {driverSchedule?.weeklySchedule ? (
                    driverSchedule.weeklySchedule.map((day: any) => (
                      <View key={day.day} style={[styles.weekRow, day.isToday && styles.todayRow]}>
                        <Text style={[styles.weekDay, day.isToday && styles.todayText]}>
                          {day.day}
                        </Text>
                        <View style={styles.weekTime}>
                          {day.isActive ? (
                            <>
                              <Text style={styles.weekTimeText}>{day.pickupWindow}</Text>
                              <Text style={styles.weekTimeText}>{day.dropoffWindow}</Text>
                            </>
                          ) : (
                            <Text style={[styles.weekTimeText, { fontStyle: 'italic', color: '#94a3b8' }]}>
                              Off Day
                            </Text>
                          )}
                        </View>
                        <View style={[styles.weekStatus, { backgroundColor: day.isActive ? '#dcfce7' : '#f1f5f9' }]}>
                          <Text style={[styles.weekStatusText, { color: day.isActive ? '#16a34a' : '#64748b' }]}>
                            {day.isActive ? 'Active' : 'Off'}
                          </Text>
                        </View>
                      </View>
                    ))
                  ) : (
                    <Text style={styles.noDataText}>No schedule available</Text>
                  )}
                </View>

                {/* Recent Trips */}
                <View style={styles.scheduleCard}>
                  <View style={styles.scheduleHeader}>
                    <Ionicons name="time" size={24} color="#f59e0b" />
                    <Text style={styles.scheduleTitle}>Recent Trips</Text>
                    {driverTrips?.stats?.total > 0 && (
                      <Text style={styles.tripCount}>{driverTrips.stats.total} total</Text>
                    )}
                  </View>
                  <View style={styles.divider} />
                  {loadingTrips ? (
                    <ActivityIndicator size="small" color="#2563eb" />
                  ) : driverTrips?.trips?.length > 0 ? (
                    driverTrips.trips.slice(0, 3).map((trip: any, index: number) => (
                      <View key={trip._id} style={[styles.tripHistoryRow, index < driverTrips.trips.slice(0, 3).length - 1 && styles.tripHistoryBorder]}>
                        <View style={styles.tripHistoryLeft}>
                          <Text style={styles.tripHistoryDate}>
                            {new Date(trip.serviceDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </Text>
                          <Text style={styles.tripHistoryRoute}>{trip.route?.name || 'Unknown Route'}</Text>
                        </View>
                        <View style={styles.tripHistoryRight}>
                          <View style={[styles.tripStatusBadge, { backgroundColor: 
                            trip.status === 'completed' ? '#dcfce7' : 
                            trip.status === 'ongoing' ? '#dbeafe' : '#fef3c7' 
                          }]}>
                            <Text style={[styles.tripStatusText, { color:
                              trip.status === 'completed' ? '#16a34a' :
                              trip.status === 'ongoing' ? '#2563eb' : '#f59e0b'
                            }]}>
                              {trip.status === 'completed' ? 'Done' : trip.status === 'ongoing' ? 'Active' : 'Scheduled'}
                            </Text>
                          </View>
                          <Text style={styles.tripHistoryStudents}>{trip.boardedCount || 0} students</Text>
                        </View>
                      </View>
                    ))
                  ) : (
                    <Text style={styles.noDataText}>No recent trips</Text>
                  )}
                </View>

                {/* Trip Stats */}
                <View style={styles.scheduleCard}>
                  <View style={styles.scheduleHeader}>
                    <Ionicons name="stats-chart" size={24} color="#8b5cf6" />
                    <Text style={styles.scheduleTitle}>Performance Stats</Text>
                  </View>
                  <View style={styles.divider} />
                  <View style={styles.statsGrid}>
                    <View style={styles.statBox}>
                      <Text style={styles.statNumber}>{driverStats?.completedTrips || 0}</Text>
                      <Text style={styles.statLabel}>Trips Done</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={styles.statNumber}>{driverStats?.tripsThisMonth || 0}</Text>
                      <Text style={styles.statLabel}>This Month</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={styles.statNumber}>{driverStats?.onTimePercentage || 0}%</Text>
                      <Text style={styles.statLabel}>On Time</Text>
                    </View>
                  </View>
                </View>
              </>
            )}
          </View>
        )}
        {activeTab === 'profile' && (
          <View style={styles.tabContent}>
            {loadingProfile ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#2563eb" />
                <Text style={styles.loadingText}>Loading profile...</Text>
              </View>
            ) : (
              <>
            <View style={styles.profileCard}>
              <View style={styles.profileHeader}>
                <View style={styles.avatarContainer}>
                  <Ionicons name="person-circle" size={80} color="#2563eb" />
                  <View style={styles.onlineIndicator} />
                </View>
                <Text style={styles.profileName}>{driverProfile?.name || currentUser?.name || 'Not available'}</Text>
                <Text style={styles.profileRole}>{formatValue(driverProfile?.code || currentUser?.code)}</Text>
                <Text style={styles.profileEmail}>{formatValue(driverProfile?.email || currentUser?.email)}</Text>
                <View style={styles.badgeContainer}>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{capitalize(driverProfile?.status || currentUser?.status)}</Text>
                  </View>
                  {driverProfile?.shift ? (
                    <View style={[styles.badge, styles.shiftBadge]}>
                      <Text style={styles.badgeText}>{capitalize(driverProfile.shift)} Shift</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </View>

            <View style={styles.profileCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="person-outline" size={24} color="#2563eb" />
                <Text style={styles.sectionTitle}>Account Details</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.detailRow}>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Phone</Text>
                  <Text style={styles.detailValue}>{formatValue(driverProfile?.phone || currentUser?.phone)}</Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>License No.</Text>
                  <Text style={styles.detailValue}>{formatValue(driverProfile?.licenseNo || driverStats?.licenseNo || currentUser?.licenseNo)}</Text>
                </View>
              </View>
              <View style={styles.detailRow}>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>License Expiry</Text>
                  <Text style={styles.detailValue}>{formatDate(driverProfile?.licenseExpiry || driverStats?.licenseExpiry)}</Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Hire Date</Text>
                  <Text style={styles.detailValue}>{formatDate(driverProfile?.hireDate || driverStats?.hireDate)}</Text>
                </View>
              </View>
            </View>

            <View style={styles.profileCard}>
              <View style={styles.sectionHeader}>
                <MaterialIcons name="directions-bus" size={24} color="#2563eb" />
                <Text style={styles.sectionTitle}>Assignment Details</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.detailRow}>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Bus Code</Text>
                  <Text style={styles.detailValue}>
                    {formatValue(assignedBus?.busId?.code || driverProfile?.assignedBusId?.code)}
                  </Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Number Plate</Text>
                  <Text style={styles.detailValue}>
                    {formatValue(assignedBus?.busId?.numberPlate || driverProfile?.assignedBusId?.numberPlate)}
                  </Text>
                </View>
              </View>
              <View style={styles.detailRow}>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Route</Text>
                  <Text style={styles.detailValue}>{formatValue(assignedBus?.routeId?.name || assignedBus?.routeId?.code)}</Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Capacity</Text>
                  <Text style={styles.detailValue}>
                    {assignedBus?.busId?.capacity || driverProfile?.assignedBusId?.capacity
                      ? `${assignedBus?.busId?.capacity || driverProfile?.assignedBusId?.capacity} seats`
                      : 'Not available'}
                  </Text>
                </View>
              </View>
              <View style={styles.detailRow}>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Bus Model</Text>
                  <Text style={styles.detailValue}>
                    {formatValue(assignedBus?.busId?.model || driverProfile?.assignedBusId?.model)}
                  </Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Assigned Since</Text>
                  <Text style={styles.detailValue}>{formatDate(assignedBus?.effectiveFrom)}</Text>
                </View>
              </View>
              <View style={styles.detailRow}>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Primary Assignment</Text>
                  <Text style={styles.detailValue}>{formatValue(assignedBus?.isPrimary)}</Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Today Trip</Text>
                  <Text style={styles.detailValue}>
                    {driverSchedule?.today?.hasTrip
                      ? capitalize(driverSchedule?.today?.trip?.status)
                      : 'Not available'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Documents Status */}
            <View style={styles.profileCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="document-text" size={24} color="#22c55e" />
                <Text style={styles.sectionTitle}>Documents</Text>
                {loadingDocs && <ActivityIndicator size="small" color="#22c55e" style={{ marginLeft: 8 }} />}
              </View>
              <View style={styles.divider} />
              {loadingDocs ? (
                <ActivityIndicator size="small" color="#22c55e" />
              ) : driverDocuments?.length > 0 ? (
                driverDocuments.map((doc: any) => (
                  <View key={doc.type} style={styles.docRow}>
                    <View style={styles.docIcon}>
                      <MaterialIcons 
                        name={doc.type === 'license' ? 'badge' : doc.type === 'medical' ? 'local-hospital' : 'shield'} 
                        size={24} 
                        color={doc.status === 'valid' || doc.status === 'verified' ? '#22c55e' : doc.status === 'expiring' ? '#f59e0b' : doc.status === 'unknown' ? '#64748b' : '#ef4444'} 
                      />
                    </View>
                    <View style={styles.docInfo}>
                      <Text style={styles.docName}>{doc.name}</Text>
                      <Text style={styles.docStatus}>
                        {doc.status === 'verified'
                          ? `Verified ${doc.lastVerified ? new Date(doc.lastVerified).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'Not available'}`
                          : doc.daysUntilExpiry != null
                            ? `${doc.daysUntilExpiry > 0 ? doc.daysUntilExpiry + ' days left' : 'Expired'}`
                            : 'Not available'}
                      </Text>
                    </View>
                    <View style={[styles.docBadge, { 
                      backgroundColor: doc.status === 'valid' || doc.status === 'verified' ? '#dcfce7' : 
                                       doc.status === 'expiring' ? '#fef3c7' : '#fee2e2' 
                    }]}>
                      <Text style={[styles.docBadgeText, { 
                        color: doc.status === 'valid' || doc.status === 'verified' ? '#16a34a' : 
                               doc.status === 'expiring' ? '#f59e0b' : '#ef4444'
                      }]}>
                        {doc.status === 'valid' ? 'Valid' : doc.status === 'verified' ? 'Verified' : 
                         doc.status === 'expiring' ? 'Expiring' : doc.status === 'unknown' ? 'Unknown' : 'Expired'}
                      </Text>
                    </View>
                  </View>
                ))
              ) : (
                <Text style={styles.noDataText}>No document information available</Text>
              )}
            </View>

            {/* Performance Stats */}
            <View style={styles.profileCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="trophy" size={24} color="#f59e0b" />
                <Text style={styles.sectionTitle}>Performance</Text>
                {loadingStats && <ActivityIndicator size="small" color="#f59e0b" style={{ marginLeft: 8 }} />}
              </View>
              <View style={styles.divider} />
              <View style={styles.perfRow}>
                <View style={styles.perfItem}>
                  <Text style={styles.perfValue}>
                    {driverStats?.rating != null ? driverStats.rating.toFixed(1) : '-'}
                  </Text>
                  <Text style={styles.perfLabel}>Rating</Text>
                </View>
                <View style={styles.perfDivider} />
                <View style={styles.perfItem}>
                  <Text style={styles.perfValue}>{driverStats?.onTimePercentage ?? 0}%</Text>
                  <Text style={styles.perfLabel}>On-Time</Text>
                </View>
                <View style={styles.perfDivider} />
                <View style={styles.perfItem}>
                  <Text style={styles.perfValue}>{driverStats?.experienceYears ?? 0}yr</Text>
                  <Text style={styles.perfLabel}>Experience</Text>
                </View>
                <View style={styles.perfDivider} />
                <View style={styles.perfItem}>
                  <Text style={styles.perfValue}>
                    {driverStats?.totalStudentsServed ?? 0}
                  </Text>
                  <Text style={styles.perfLabel}>Students</Text>
                </View>
                <View style={styles.perfDivider} />
                <View style={styles.perfItem}>
                  <Text style={styles.perfValue}>
                    {driverStats?.totalTrips != null && driverStats.totalTrips >= 1000
                      ? `${(driverStats.totalTrips / 1000).toFixed(1)}k`
                      : driverStats?.totalTrips ?? 0}
                  </Text>
                  <Text style={styles.perfLabel}>Trips</Text>
                </View>
              </View>
            </View>

            <View style={styles.profileCard}>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => toggleProfileSection('notifications')}
              >
                <Ionicons name="notifications-outline" size={24} color="#64748b" />
                <Text style={styles.menuText}>Notifications</Text>
                {notificationUnreadCount > 0 ? (
                  <View style={styles.menuBadge}>
                    <Text style={styles.menuBadgeText}>{notificationUnreadCount}</Text>
                  </View>
                ) : null}
                <Ionicons
                  name={openProfileSection === 'notifications' ? 'chevron-down' : 'chevron-forward'}
                  size={20}
                  color="#94a3b8"
                />
              </TouchableOpacity>
              {openProfileSection === 'notifications' ? (
                <DriverNotificationsPanel
                  loading={loadingNotifications}
                  notifications={driverNotifications}
                  unreadCount={notificationUnreadCount}
                />
              ) : null}

              <View style={styles.menuDivider} />
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => toggleProfileSection('privacy')}
              >
                <Ionicons name="shield-outline" size={24} color="#64748b" />
                <Text style={styles.menuText}>Privacy & Security</Text>
                <Ionicons
                  name={openProfileSection === 'privacy' ? 'chevron-down' : 'chevron-forward'}
                  size={20}
                  color="#94a3b8"
                />
              </TouchableOpacity>
              {openProfileSection === 'privacy' ? (
                <DriverPrivacyPanel loading={loadingSecurity} security={accountSecurity} />
              ) : null}

              <View style={styles.menuDivider} />
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => toggleProfileSection('support')}
              >
                <Ionicons name="help-circle-outline" size={24} color="#64748b" />
                <Text style={styles.menuText}>Help & Support</Text>
                <Ionicons
                  name={openProfileSection === 'support' ? 'chevron-down' : 'chevron-forward'}
                  size={20}
                  color="#94a3b8"
                />
              </TouchableOpacity>
              {openProfileSection === 'support' ? (
                <DriverSupportPanel loading={loadingSupport} support={supportInfo} />
              ) : null}

              <View style={styles.menuDivider} />
              <TouchableOpacity 
                style={[styles.menuItem, styles.logoutMenuItem]}
                onPress={async () => {
                  await logout();
                  onLogout?.();
                  router.replace('/');
                }}
              >
                <Ionicons name="log-out-outline" size={24} color="#ef4444" />
                <Text style={styles.logoutMenuText}>Logout</Text>
              </TouchableOpacity>
            </View>
              </>
            )}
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
  // Schedule & Profile Tab Styles
  tabContent: {
    padding: 16,
    paddingBottom: 100,
  },
  scheduleCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  scheduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  scheduleTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginLeft: 12,
    flex: 1,
  },
  scheduleStatusBadge: {
    backgroundColor: '#dbeafe',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  scheduleStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563eb',
  },
  divider: {
    height: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: 12,
  },
  tripDetail: {
    gap: 12,
  },
  tripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tripLabel: {
    fontSize: 14,
    color: '#64748b',
    width: 100,
  },
  tripValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    flex: 1,
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  todayRow: {
    backgroundColor: '#eff6ff',
    borderRadius: 8,
    paddingHorizontal: 8,
    marginHorizontal: -8,
  },
  weekDay: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
    width: 80,
  },
  todayText: {
    color: '#2563eb',
  },
  weekTime: {
    flex: 1,
    gap: 2,
  },
  weekTimeText: {
    fontSize: 12,
    color: '#64748b',
  },
  weekStatus: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  weekStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: '#2563eb',
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
  },
  // Profile Styles
  profileCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  profileHeader: {
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 16,
    height: 16,
    backgroundColor: '#22c55e',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'white',
  },
  profileName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1e293b',
  },
  profileRole: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  profileEmail: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 2,
  },
  badgeContainer: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  badge: {
    backgroundColor: '#dbeafe',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  shiftBadge: {
    backgroundColor: '#dcfce7',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563eb',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginLeft: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  docIcon: {
    width: 40,
    height: 40,
    backgroundColor: '#f0fdf4',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  docInfo: {
    flex: 1,
    marginLeft: 12,
  },
  docName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },
  docStatus: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  docBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  docBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  perfRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  perfItem: {
    flex: 1,
    alignItems: 'center',
  },
  perfValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#f59e0b',
  },
  perfLabel: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
  },
  perfDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#e2e8f0',
  },
  supportRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0',
  },
  supportLabel: {
    flex: 1,
    color: '#64748b',
    fontSize: 14,
  },
  supportValue: {
    flex: 1,
    textAlign: 'right',
    color: '#1e293b',
    fontSize: 14,
    fontWeight: '600',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  menuText: {
    flex: 1,
    fontSize: 15,
    color: '#475569',
    marginLeft: 12,
  },
  menuBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    marginRight: 8,
  },
  menuBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  menuDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginLeft: 44,
  },
  logoutMenuItem: {
    marginTop: 8,
  },
  logoutMenuText: {
    flex: 1,
    fontSize: 15,
    color: '#ef4444',
    fontWeight: '600',
    marginLeft: 12,
  },
  // Loading and empty states
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#64748b',
  },
  noDataText: {
    fontSize: 14,
    color: '#94a3b8',
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 20,
  },
  // Trip history styles
  tripCount: {
    fontSize: 12,
    color: '#64748b',
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tripHistoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  tripHistoryBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  tripHistoryLeft: {
    flex: 1,
  },
  tripHistoryDate: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  tripHistoryRoute: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  tripHistoryRight: {
    alignItems: 'flex-end',
  },
  tripStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 4,
  },
  tripStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  tripHistoryStudents: {
    fontSize: 11,
    color: '#64748b',
  },
});