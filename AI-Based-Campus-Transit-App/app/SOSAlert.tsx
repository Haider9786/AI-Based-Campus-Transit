import { AlertCircle, AlertTriangle } from "lucide-react-native";
import React, { useState, useEffect } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
} from "react-native";
import { studentApi } from "../services/api/studentApi";
import { useAuth } from "../services/context/AuthContext";
import * as Location from "expo-location";

interface SOSAlertProps {
  userRole: "student" | "driver";
  userName: string;
}

interface SOSAlertItem {
  id: string;
  studentName: string;
  location: string;
  time: string;
  status: "active" | "resolved";
  message: string;
}

export default function SOSAlert({ userRole, userName }: SOSAlertProps) {
  const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sosMessage, setSosMessage] = useState("");
  const [currentLocation, setCurrentLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [addressText, setAddressText] = useState("Locating...");
  const [studentRoute, setStudentRoute] = useState<any>(null);

  const [alerts, setAlerts] = useState<SOSAlertItem[]>([
    {
      id: "1",
      studentName: "Sarah Ahmed",
      location: "Near Balkassar Stop",
      time: "2 min ago",
      status: "active",
      message: "Emergency assistance needed",
    },
    {
      id: "2",
      studentName: "Ali Hassan",
      location: "Dhudihal Stop",
      time: "15 min ago",
      status: "resolved",
      message: "Medical emergency - resolved",
    },
  ]);

  // Get student route info and location when dialog opens
  useEffect(() => {
    if (isDialogOpen && userRole === "student") {
      fetchLocationAndRoute();
    }
  }, [isDialogOpen]);

  const fetchLocationAndRoute = async () => {
    try {
      // Get current location
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setAddressText("Location permission denied");
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      
      setCurrentLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      // Try to get address from coordinates
      try {
        const reverseGeocode = await Location.reverseGeocodeAsync({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        });
        
        if (reverseGeocode.length > 0) {
          const addr = reverseGeocode[0];
          setAddressText(`${addr.street || ""}, ${addr.city || ""}, ${addr.region || ""}`);
        } else {
          setAddressText(`${location.coords.latitude.toFixed(4)}, ${location.coords.longitude.toFixed(4)}`);
        }
      } catch {
        setAddressText(`${location.coords.latitude.toFixed(4)}, ${location.coords.longitude.toFixed(4)}`);
      }

      // Get student's route info (optional - SOS works without route)
      try {
        const routeData = await studentApi.getRoutes();
        if (routeData.success && routeData.route) {
          setStudentRoute(routeData.route);
        }
      } catch (routeErr) {
        console.log('No route assigned, but SOS still works:', routeErr);
        // SOS can still be sent without route info
      }
    } catch (error) {
      console.error("Error getting location/route:", error);
      setAddressText("Unable to get location");
    }
  };

  const handleSendSOS = async () => {
    console.log("SOS Button clicked");
    console.log("Current location:", currentLocation);
    console.log("Address:", addressText);
    
    if (!currentLocation) {
      console.log("No location - aborting");
      Alert.alert("Error", "Unable to get your location. Please wait for GPS.");
      return;
    }

    setIsSending(true);

    try {
      console.log("Calling studentApi.submitSOS...");
      // Submit SOS to backend
      const response = await studentApi.submitSOS(
        studentRoute?._id || "unknown", // Use route ID as bus ID fallback
        currentLocation,
        sosMessage || addressText
      );
      
      console.log("SOS Response:", response);

      if (response.success) {
        Alert.alert(
          "🚨 SOS Alert Sent!",
          "Driver & Campus Security have been notified. Help is on the way!"
        );
        
        // Add to local alerts list
        const newAlert: SOSAlertItem = {
          id: Date.now().toString(),
          studentName: user?.name || "You",
          location: addressText,
          time: "Just now",
          status: "active",
          message: sosMessage || "Emergency assistance needed",
        };
        setAlerts(prev => [newAlert, ...prev]);
      } else {
        Alert.alert("Error", "Failed to send SOS. Please try again or call emergency services.");
      }
    } catch (error: any) {
      console.error("SOS Error details:", error);
      Alert.alert(
        "Error",
        error?.message || "Failed to send SOS. Please try again or call emergency services directly."
      );
    } finally {
      setIsSending(false);
      setIsDialogOpen(false);
      setSosMessage("");
    }
  };

  const handleResolveAlert = (alertId: string) => {
    setAlerts(
      alerts.map((a) =>
        a.id === alertId ? { ...a, status: "resolved" } : a
      )
    );
    Alert.alert("Resolved", "Alert marked as resolved");
  };

  // STUDENT VIEW
  if (userRole === "student") {
    return (
      <>
        {/* Floating SOS Button */}
        <TouchableOpacity
          onPress={() => setIsDialogOpen(true)}
          style={styles.sosButton}
        >
          <AlertCircle color="white" size={32} />
        </TouchableOpacity>

        {/* SOS Modal */}
        <Modal visible={isDialogOpen} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <AlertCircle color="red" size={24} />
                <Text style={styles.modalTitle}>Emergency SOS Alert</Text>
              </View>

              <Text style={styles.modalDescription}>
                This will notify the driver and campus security immediately.
              </Text>

              <TextInput
                value={sosMessage}
                onChangeText={setSosMessage}
                placeholder="Describe emergency..."
                multiline
                style={styles.textArea}
              />

              <View style={styles.infoBox}>
                <Text style={styles.infoText}>
                  <Text style={styles.bold}>Location:</Text> {addressText}
                  {addressText === "Locating..." && (
                    <ActivityIndicator size="small" color="#991b1b" style={{ marginLeft: 8 }} />
                  )}
                </Text>
                {studentRoute && (
                  <Text style={styles.infoText}>
                    <Text style={styles.bold}>Route:</Text> {studentRoute.name} ({studentRoute.code})
                  </Text>
                )}
                <Text style={styles.infoText}>
                  <Text style={styles.bold}>Time:</Text>{" "}
                  {new Date().toLocaleTimeString()}
                </Text>
              </View>

              <View style={styles.buttonRow}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setIsDialogOpen(false)}
                  disabled={isSending}
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.sendBtn,
                    (!currentLocation || addressText === "Locating...") && styles.sendBtnDisabled
                  ]}
                  onPress={handleSendSOS}
                  disabled={isSending || !currentLocation || addressText === "Locating..."}
                >
                  {isSending ? (
                    <ActivityIndicator color="white" />
                  ) : !currentLocation || addressText === "Locating..." ? (
                    <Text style={styles.sendText}>Getting Location...</Text>
                  ) : (
                    <Text style={styles.sendText}>Send SOS</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </>
    );
  }

  // DRIVER VIEW
  return (
    <ScrollView style={{ padding: 16 }}>
      <Text style={styles.heading}>SOS Alerts</Text>
      <Text style={styles.subHeading}>Emergency alerts from students</Text>

      {/* No Active Alerts */}
      {alerts.filter((a) => a.status === "active").length === 0 && (
        <View style={styles.card}>
          <AlertCircle size={64} color="#999" />
          <Text style={styles.cardText}>No active SOS alerts</Text>
          <Text style={styles.cardSubText}>All clear on your route</Text>
        </View>
      )}

      {/* Alerts List */}
      {alerts.map((alert) => (
        <View
          key={alert.id}
          style={[
            styles.alertCard,
            alert.status === "active" && styles.activeAlertCard,
          ]}
        >
          <View style={styles.alertHeader}>
            <View style={styles.alertLeft}>
              <View
                style={[
                  styles.iconCircle,
                  alert.status === "active"
                    ? styles.redBg
                    : styles.grayBg,
                ]}
              >
                <AlertTriangle color="white" size={20} />
              </View>

              <View>
                <Text style={styles.studentName}>{alert.studentName}</Text>
                <Text style={styles.location}>{alert.location}</Text>
                <Text style={styles.time}>{alert.time}</Text>
              </View>
            </View>

            <Text
              style={[
                styles.badge,
                alert.status === "active"
                  ? styles.badgeActive
                  : styles.badgeResolved,
              ]}
            >
              {alert.status === "active" ? "ACTIVE" : "Resolved"}
            </Text>
          </View>

          <Text style={styles.message}>{alert.message}</Text>

          {alert.status === "active" && (
            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={styles.callBtn}
                onPress={() => window.alert("Calling student...")}
              >
                <Text style={styles.callText}>Call</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.resolveBtn}
                onPress={() => handleResolveAlert(alert.id)}
              >
                <Text style={styles.resolveText}>Mark Resolved</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      ))}

      {/* Emergency Protocol */}
      <View style={styles.protocolCard}>
        <AlertCircle size={20} color="#b7791f" />
        <Text style={styles.protocolText}>
          Contact student immediately when an SOS is received. Notify campus
          security if needed.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sosButton: {
    position: "absolute",
    bottom: 80,
    right: 20,
    backgroundColor: "red",
    padding: 18,
    borderRadius: 50,
    elevation: 6,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "white",
    padding: 20,
    borderRadius: 12,
  },
  modalTitle: { fontSize: 18, marginLeft: 8, color: "red", fontWeight: "bold" },
  modalDescription: { marginVertical: 10, color: "#666" },
  textArea: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    padding: 10,
    height: 90,
    textAlignVertical: "top",
  },
  infoBox: {
    backgroundColor: "#fee2e2",
    padding: 10,
    borderRadius: 10,
    marginTop: 10,
  },
  infoText: { fontSize: 13, color: "#991b1b" },
  bold: { fontWeight: "bold" },

  buttonRow: { flexDirection: "row", marginTop: 15 },
  cancelBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ccc",
    marginRight: 8,
  },
  cancelText: { textAlign: "center" },
  sendBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: "red",
  },
  sendBtnDisabled: {
    backgroundColor: "#999",
  },
  sendText: { color: "white", textAlign: "center" },

  heading: { fontSize: 20, fontWeight: "bold" },
  subHeading: { color: "#555", marginBottom: 10 },

  card: {
    padding: 30,
    backgroundColor: "white",
    alignItems: "center",
    borderRadius: 12,
    marginBottom: 20,
  },
  cardText: { color: "#666", marginTop: 10 },
  cardSubText: { color: "#999", marginTop: 4, fontSize: 12 },

  alertCard: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  activeAlertCard: {
    backgroundColor: "#fee2e2",
    borderColor: "#fca5a5",
  },

  alertHeader: { flexDirection: "row", justifyContent: "space-between" },
  alertLeft: { flexDirection: "row", gap: 10 },

  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  redBg: { backgroundColor: "red" },
  grayBg: { backgroundColor: "gray" },

  studentName: { fontWeight: "bold" },
  location: { fontSize: 12, color: "#666" },
  time: { fontSize: 11, color: "#888" },

  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    fontSize: 12,
    color: "white",
  },
  badgeActive: { backgroundColor: "red" },
  badgeResolved: { backgroundColor: "gray" },

  message: { marginTop: 10, color: "#444" },

  callBtn: {
    flex: 1,
    padding: 10,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    marginRight: 8,
  },
  callText: { textAlign: "center" },

  resolveBtn: {
    flex: 1,
    padding: 10,
    backgroundColor: "green",
    borderRadius: 8,
  },
  resolveText: { color: "white", textAlign: "center" },

  protocolCard: {
    flexDirection: "row",
    backgroundColor: "#fef9c3",
    padding: 15,
    borderRadius: 12,
    marginTop: 10,
    alignItems: "center",
    gap: 10,
    borderColor: "#fde047",
    borderWidth: 1,
  },
  protocolText: { flex: 1, color: "#8a6d1a" },
});
