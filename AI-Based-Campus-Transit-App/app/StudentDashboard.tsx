import { Entypo, Feather, Ionicons, MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState, useCallback } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View, Platform, RefreshControl } from "react-native";
import Toast from "react-native-toast-message";
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import type { User } from "../services/api/authApi";
import { useAuth } from "../services/context/AuthContext";
import { useRealtime } from "../services/hooks/useRealtime";
import { authApi } from "../services/api/authApi";
import { SERVER_BASE_URL } from '../services/api/networkConfig';
import BusTracker from "./BusTracker";
import EnrollmentForm from "./EnrollmentForm";
import FeePayment from "./FeePayment";
import { Notifications } from "./Notifications";
import QRCodeDisplay from "./QRCodeDisplay";
import RoutesList from "./RoutesList";
import SOSAlert from "./SOSAlert";
import ServiceOptOut from "./ServiceOptOut";
import { StudentProfile } from "./StudentProfile";
import { socketService } from "../services/api/socket";
import ProfileHeader from "../components/ProfileHeader";
import ComplaintForm from "../components/ComplaintForm";
import { Colors, Spacing, BorderRadius, Typography, Shadows } from "./constants/design";

type TabType = "routes" | "profile" | "enrollment" | "tracker" | "notifications" | "schedule";

interface EnrollmentData {
  fullName: string;
  fatherName: string;
  cnic: string;
  homeAddress: string;
  email: string;
  contactNumber: string;
  emergencyContact: string;
  route: string;
}

interface PaymentInfo {
  transactionId: string;
  amount: number;
  issueDate: string;
  expiryDate: string;
}

interface StudentDashboardProps {
  user?: User;
  onLogout?: () => void;
}

export default function StudentDashboard({ user, onLogout }: StudentDashboardProps) {
  const router = useRouter();
  const { user: authUser, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>("routes"); // Start with routes
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [isPaymentComplete, setIsPaymentComplete] = useState(false);
  const [isPaymentVerified, setIsPaymentVerified] = useState(false); // Admin verification status
  const [enrollmentData, setEnrollmentData] = useState<EnrollmentData | null>(null);
  const [mlInfo, setMlInfo] = useState<{ stops: number; eta: string }>({ stops: 0, eta: '-' });
  const [paymentInfo, setPaymentInfo] = useState<PaymentInfo | null>(null);
  const [showComplaintForm, setShowComplaintForm] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isTracking, setIsTracking] = useState(false);
  const [trackingInterval, setTrackingInterval] = useState<ReturnType<typeof setInterval> | null>(null);
  
  // Real-time socket connection
  useRealtime();
  
  // Use auth user if prop not provided
  const currentUser = authUser || user;

  // Check payment verification status on mount
  useEffect(() => {
    if (currentUser?.paymentVerified) {
      setIsPaymentVerified(true);
    }
  }, [currentUser]);

  // Start location tracking when payment is verified
  useEffect(() => {
    if (isPaymentVerified && !isTracking) {
      startLocationTracking();
    }
    return () => {
      stopLocationTracking();
    };
  }, [isPaymentVerified]);

  // Start location tracking
  const startLocationTracking = useCallback(async () => {
    if (!isPaymentVerified) return;

    try {
      // Check if location services are enabled
      const enabled = await Location.hasServicesEnabledAsync();
      if (!enabled) {
        console.log('[Student] Location services not enabled');
        return;
      }

      // Request location permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('[Student] Location permission denied');
        return;
      }

      setIsTracking(true);

      // Helper to send location
      const sendLocation = async () => {
        try {
          let location = null;

          // Try current position first
          try {
            location = await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            });
          } catch (currentErr) {
            // Fallback: try last known position
            console.log('[Student] getCurrentPosition failed, trying last known position...');
            location = await Location.getLastKnownPositionAsync();
            if (!location) {
              console.log('[Student] No last known position available');
              return;
            }
          }

          const lat = location.coords.latitude;
          const lng = location.coords.longitude;

          // Send location update via API
          const token = await AsyncStorage.getItem('token');
          await fetch(`${SERVER_BASE_URL}/api/mobile/student/location`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({
              location: {
                latitude: lat,
                longitude: lng,
              },
            }),
          });
          console.log('[Student] Location sent:', lat, lng);
        } catch (err) {
          console.error('[Student] Error sending location:', err);
          // Don't stop tracking on individual errors, just log them
        }
      };

      // Send immediately on start so student appears right away
      sendLocation();

      const interval = setInterval(sendLocation, 10000); // Update every 10 seconds
      setTrackingInterval(interval);
    } catch (err) {
      console.error('[Student] Error starting location tracking:', err);
    }
  }, [isPaymentVerified]);

  // Stop location tracking
  const stopLocationTracking = useCallback(() => {
    setIsTracking(false);
    if (trackingInterval) {
      clearInterval(trackingInterval);
      setTrackingInterval(null);
    }
  }, [trackingInterval]);

  // Refresh all data
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      // Refresh user data from auth
      const userData = await authApi.getStoredUser();
      if (userData) {
        if (userData.paymentVerified) {
          setIsPaymentVerified(true);
        }
      }
      console.log('[StudentDashboard] All data refreshed');
    } catch (error) {
      console.error('[StudentDashboard] Error refreshing data:', error);
    } finally {
      setRefreshing(false);
    }
  }, [currentUser]);
  
  useEffect(() => {
    socketService.onStopSuggestions((data: any[]) => {
      setMlInfo((prev) => ({ ...prev, stops: Array.isArray(data) ? data.length : 0 }));
    });
    socketService.onRouteOptimized((data: any) => {
      setMlInfo((prev) => ({ ...prev, eta: String(data?.estimatedTotalMinutes || '-') }));
    });
    
    // Listen for payment verification
    socketService.onPaymentVerified((data: any) => {
      if (data.verified) {
        setIsPaymentVerified(true);
        // Update user object to reflect verification
        if (currentUser) {
          (currentUser as any).paymentVerified = true;
        }
        Alert.alert('Payment Verified', 'Your payment has been verified! All features are now unlocked.');
      } else {
        Alert.alert('Payment Rejected', data.notes || 'Your payment was rejected. Please contact support.');
      }
    });
    
    return () => {
      socketService.off('stops:suggestions');
      socketService.off('route:optimized');
      socketService.off('payment:verified');
    };
  }, []);

  const handlePaymentSuccess = (transactionId: string, amount: number) => {
    const issueDate = new Date().toLocaleDateString("en-GB");
    const expiryDate = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toLocaleDateString("en-GB");

    setPaymentInfo({
      transactionId,
      amount,
      issueDate,
      expiryDate,
    });

    setIsPaymentComplete(true);
    // Payment verification will be handled by admin via socket events
  };

  const renderEnrollmentContent = () => {
    if (!isEnrolled)
      return <EnrollmentForm />;

    if (!isPaymentComplete)
      return (
        <FeePayment
          onPaymentSuccess={handlePaymentSuccess}
          isPaymentComplete={isPaymentComplete}
          enrollmentData={
            enrollmentData
              ? {
                  fullName: enrollmentData.fullName,
                  route: enrollmentData.route,
                }
              : undefined
          }
        />
      );

    if (enrollmentData && paymentInfo)
      return (
        <QRCodeDisplay
          studentData={{
            fullName: enrollmentData.fullName,
            email: enrollmentData.email,
            route: enrollmentData.route,
            cnic: enrollmentData.cnic,
          }}
          transactionId={paymentInfo.transactionId}
          amount={paymentInfo.amount}
          issueDate={paymentInfo.issueDate}
          expiryDate={paymentInfo.expiryDate}
        />
      );

    return null;
  };

  // Show loading if no user data available
  if (!currentUser) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#f8fafc" }}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={{ marginTop: 16, color: "#64748b" }}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {/* Profile Header */}
      <ProfileHeader
        userType="student"
        userName={currentUser.name}
        userEmail={currentUser.email}
        onLogout={async () => {
          await logout();
          if (onLogout) onLogout();
          router.replace("/");
        }}
      />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>AI-based Campus Transit</Text>
        <Text style={styles.headerSubtitle}>Smart University Bus System</Text>
      </View>

      {/* Page Content */}
      <ScrollView
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#3b82f6"
            colors={['#3b82f6']}
          />
        }
      >
        {activeTab === "tracker" && (
          isPaymentVerified ? <BusTracker /> : (
            <View style={{ padding: 16, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="lock-closed" size={48} color="#64748b" />
              <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#1f2937', marginTop: 16 }}>
                Tracker Locked
              </Text>
              <Text style={{ fontSize: 14, color: '#64748b', textAlign: 'center', marginTop: 8 }}>
                Complete payment and wait for admin verification to unlock tracker features.
              </Text>
            </View>
          )
        )}
        {activeTab === "routes" && <RoutesList />}
        {activeTab === "notifications" && (
          isPaymentVerified ? <Notifications /> : (
            <View style={{ padding: 16, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="lock-closed" size={48} color="#64748b" />
              <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#1f2937', marginTop: 16 }}>
                Notifications Locked
              </Text>
              <Text style={{ fontSize: 14, color: '#64748b', textAlign: 'center', marginTop: 8 }}>
                Complete payment and wait for admin verification to unlock notifications.
              </Text>
            </View>
          )
        )}
        {activeTab === "profile" && (
          <View style={{ padding: 16 }}>
            <StudentProfile user={currentUser} />

            {/* Complaint/Feedback Button */}
            <TouchableOpacity
              style={{
                marginTop: 16,
                backgroundColor: "#f59e0b",
                padding: 16,
                borderRadius: 12,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                shadowColor: "#f59e0b",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 4,
                elevation: 5,
              }}
              onPress={() => setShowComplaintForm(true)}
            >
              <Ionicons name="megaphone" size={20} color="white" />
              <Text style={{ color: "white", fontSize: 16, fontWeight: "600" }}>
                Submit Complaint/Feedback
              </Text>
            </TouchableOpacity>
            
            {/* Logout Button */}
            <TouchableOpacity
              style={{
                marginTop: 24,
                backgroundColor: "#ef4444",
                padding: 16,
                borderRadius: 12,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                shadowColor: "#ef4444",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 4,
                elevation: 5,
              }}
              onPress={() => {
                Alert.alert(
                  "Logout",
                  "Are you sure you want to logout?",
                  [
                    {
                      text: "Cancel",
                      style: "cancel",
                    },
                    {
                      text: "Logout",
                      style: "destructive",
                      onPress: async () => {
                        try {
                          await logout();
                          if (onLogout) onLogout();
                          router.replace("/");
                          Toast.show({
                            type: "success",
                            text1: "Logged out successfully",
                          });
                        } catch (error) {
                          console.error("Logout error:", error);
                          Toast.show({
                            type: "error",
                            text1: "Logout failed",
                            text2: "Please try again",
                          });
                        }
                      },
                    },
                  ]
                );
              }}
            >
              <Ionicons name="log-out-outline" size={20} color="white" />
              <Text style={{ color: "white", fontWeight: "600", fontSize: 16 }}>
                Logout
              </Text>
            </TouchableOpacity>
          </View>
        )}
        {activeTab === "enrollment" && renderEnrollmentContent()}
        {activeTab === "schedule" && (
          isPaymentVerified ? <ServiceOptOut /> : (
            <View style={{ padding: 16, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="lock-closed" size={48} color="#64748b" />
              <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#1f2937', marginTop: 16 }}>
                Schedule Locked
              </Text>
              <Text style={{ fontSize: 14, color: '#64748b', textAlign: 'center', marginTop: 8 }}>
                Complete payment and wait for admin verification to unlock schedule features.
              </Text>
            </View>
          )
        )}
      </ScrollView>

      {/* SOS Alert Floating Button - Show only after payment verification */}
      {isPaymentVerified && <SOSAlert userRole="student" userName={currentUser?.name || "Student"} />}

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        {/* Always show Routes */}
        <NavButton
          label="Routes"
          active={activeTab === "routes"}
          icon={<Entypo name="map" size={22} />}
          onPress={() => setActiveTab("routes")}
        />

        {/* Show other tabs only after payment verification */}
        {isPaymentVerified && (
          <>
            <NavButton
              label="Tracker"
              active={activeTab === "tracker"}
              icon={<Feather name="navigation" size={22} />}
              onPress={() => setActiveTab("tracker")}
            />

            <NavButton
              label="Schedule"
              active={activeTab === "schedule"}
              icon={<MaterialIcons name="date-range" size={22} />}
              onPress={() => setActiveTab("schedule")}
            />

            <NavButton
              label="Alerts"
              active={activeTab === "notifications"}
              icon={<Ionicons name="notifications-outline" size={22} />}
              onPress={() => setActiveTab("notifications")}
            />
          </>
        )}

        {/* Always show Pass/Enrollment */}
        <View style={{ position: "relative" }}>
          <NavButton
            label="Pass"
            active={activeTab === "enrollment"}
            icon={<Ionicons name="document-text-outline" size={22} />}
            onPress={() => setActiveTab("enrollment")}
          />

          {isPaymentComplete && <View style={styles.greenDot} />}
        </View>

        {/* Always show Profile */}
        <NavButton
          label="Account"
          active={activeTab === "profile"}
          icon={<Ionicons name="person-circle-outline" size={22} />}
          onPress={() => setActiveTab("profile")}
        />
      </View>

      {/* Complaint Form Modal */}
      {showComplaintForm && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Submit Complaint</Text>
              <TouchableOpacity onPress={() => setShowComplaintForm(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalContent}>
              <ComplaintForm onClose={() => setShowComplaintForm(false)} />
            </View>
          </View>
        </View>
      )}

      <Toast />
    </View>
  );
}

/* Bottom Navigation Button Component */
function NavButton({
  label,
  active,
  icon,
  onPress,
}: {
  label: string;
  active: boolean;
  icon: any;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.navButton}>
      <View>{icon}</View>
      <Text style={[styles.navLabel, { color: active ? "#2563eb" : "#94a3b8" }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  header: {
    backgroundColor: Colors.primary[600],
    paddingVertical: Spacing.xl,
    alignItems: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },

  headerTitle: {
    color: Colors.text.inverse,
    fontSize: Typography.xl,
    paddingTop: Spacing.sm,
    fontWeight: Typography.semibold,
  },

  headerSubtitle: {
    color: Colors.primary[100],
    fontSize: Typography.xs,
    marginTop: Spacing.xs,
  },

  bottomNav: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 70,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderColor: Colors.slate[200],
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    elevation: 8,
    paddingBottom: 25,
    ...Shadows.lg,
  },

  modalOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 2000,
  },
  modalContainer: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    width: "90%",
    height: "85%",
    minHeight: 500,
    overflow: "hidden",
    elevation: 8,
    ...Shadows.xl,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.slate[200],
    backgroundColor: Colors.slate[50],
  },
  modalTitle: {
    fontSize: Typography.lg,
    fontWeight: Typography.semibold,
    color: Colors.text.primary,
  },
  modalContent: {
    flex: 1,
    overflow: "hidden",
  },

  navButton: {
    alignItems: "center",
    justifyContent: "center",
  },

  navLabel: {
    fontSize: Typography.xs,
    marginTop: Spacing.xs,
  },

  greenDot: {
    position: "absolute",
    top: 0,
    right: 12,
    width: 10,
    height: 10,
    backgroundColor: Colors.success,
    borderRadius: BorderRadius.full,
  },
});