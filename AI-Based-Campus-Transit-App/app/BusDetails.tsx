import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ToastAndroid,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";

interface MaintenanceItem {
  id: string;
  component: string;
  status: "good" | "warning" | "critical";
  lastService: string;
  nextService: string;
  health: number;
  prediction: string;
}

export default function BusDetailsScreen() {
  const busInfo = {
    number: "UNI-BUS-001",
    model: "Mercedes-Benz Sprinter",
    year: "2022",
    capacity: 42,
    mileage: "45,234 km",
    fuelLevel: 75,
    lastInspection: "15 Nov 2024",
    nextInspection: "15 Dec 2024",
    status: "Active",
  };

  const maintenanceItems: MaintenanceItem[] = [
    {
      id: "1",
      component: "Engine Oil",
      status: "good",
      lastService: "10 Nov 2024",
      nextService: "10 Dec 2024",
      health: 85,
      prediction: "Good condition, next service in 15 days",
    },
    {
      id: "2",
      component: "Brake Pads",
      status: "warning",
      lastService: "01 Oct 2024",
      nextService: "28 Nov 2024",
      health: 45,
      prediction: "Service recommended within 3 days",
    },
    {
      id: "3",
      component: "Tires",
      status: "good",
      lastService: "05 Nov 2024",
      nextService: "05 Feb 2025",
      health: 78,
      prediction: "Excellent condition",
    },
    {
      id: "4",
      component: "Battery",
      status: "warning",
      lastService: "20 Sep 2024",
      nextService: "30 Nov 2024",
      health: 55,
      prediction: "Voltage drops detected, check soon",
    },
    {
      id: "5",
      component: "Air Filter",
      status: "critical",
      lastService: "15 Aug 2024",
      nextService: "20 Nov 2024",
      health: 25,
      prediction: "Immediate replacement required",
    },
  ];

  const showToast = (msg: string) => {
    ToastAndroid.show(msg, ToastAndroid.SHORT);
  };

  const getStatusColor = (status: MaintenanceItem["status"]) => {
    if (status === "good") return styles.statusGood;
    if (status === "warning") return styles.statusWarning;
    return styles.statusCritical;
  };

  const getHealthColor = (health: number) => {
    if (health >= 70) return "#22c55e";
    if (health >= 40) return "#eab308";
    return "#ef4444";
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Bus Details</Text>
      <Text style={styles.subtitle}>
        Vehicle information & predictive maintenance
      </Text>

      {/* Bus Information */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.cardTitle}>Bus Information</Text>
            <Text style={styles.cardSubtitle}>{busInfo.model}</Text>
          </View>
          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>{busInfo.status}</Text>
          </View>
        </View>

        <View style={styles.row}>
          <Info label="Bus Number" value={busInfo.number} />
          <Info label="Year" value={busInfo.year} />
          <Info label="Capacity" value={`${busInfo.capacity} passengers`} />
          <Info label="Mileage" value={busInfo.mileage} />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Fuel Level</Text>
          <View style={styles.progressBar}>
            <View
              style={[styles.progressFill, { width: `${busInfo.fuelLevel}%` }]}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text>Last Inspection: {busInfo.lastInspection}</Text>
          <Text>Next Inspection: {busInfo.nextInspection}</Text>
        </View>
      </View>

      {/* Maintenance */}
      <Text style={styles.smallTitle}>Component Status</Text>

      {maintenanceItems.map((item) => (
        <View key={item.id} style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>{item.component}</Text>
            <Text style={[styles.badge, getStatusColor(item.status)]}>
              {item.status}
            </Text>
          </View>

          <Text style={styles.label}>{item.prediction}</Text>

          <View style={styles.section}>
            <Text>Health: {item.health}%</Text>
            <View style={styles.progressBar}>
              <View
                style={{
                  width: `${item.health}%`,
                  height: 8,
                  borderRadius: 10,
                  backgroundColor: getHealthColor(item.health),
                }}
              />
            </View>
          </View>

          <Text>Last Service: {item.lastService}</Text>
          <Text>Next Service: {item.nextService}</Text>

          {item.status !== "good" && (
            <TouchableOpacity
              style={styles.button}
              onPress={() =>
                showToast(`${item.component} maintenance scheduled`)
              }
            >
              <Feather name="calendar" size={16} color="white" />
              <Text style={styles.buttonText}>Schedule Maintenance</Text>
            </TouchableOpacity>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

/* 🔹 Small reusable info block */
function Info({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <Text>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 15, backgroundColor: "#f8fafc" },
  title: { fontSize: 22, fontWeight: "bold" },
  subtitle: { fontSize: 14, color: "#6b7280", marginBottom: 10 },

  card: {
    backgroundColor: "white",
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    elevation: 2,
  },

  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  cardTitle: { fontSize: 16, fontWeight: "bold" },
  cardSubtitle: { fontSize: 12, color: "#6b7280" },

  statusBadge: {
    backgroundColor: "#16a34a",
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  statusText: { color: "white", fontWeight: "bold" },

  row: { flexDirection: "row", flexWrap: "wrap", gap: 15 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between" },

  label: { fontSize: 12, color: "#6b7280" },
  section: { marginTop: 10 },

  progressBar: {
    height: 8,
    backgroundColor: "#e5e7eb",
    borderRadius: 10,
    marginTop: 5,
  },
  progressFill: {
    height: 8,
    backgroundColor: "#2563eb",
    borderRadius: 10,
  },

  smallTitle: { fontSize: 16, fontWeight: "bold", marginVertical: 10 },

  badge: {
    paddingHorizontal: 8,
    borderRadius: 6,
    color: "white",
    textTransform: "capitalize",
  },

  statusGood: { backgroundColor: "#16a34a" },
  statusWarning: { backgroundColor: "#eab308" },
  statusCritical: { backgroundColor: "#dc2626" },

  button: {
    marginTop: 10,
    backgroundColor: "#2563eb",
    padding: 10,
    borderRadius: 8,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  buttonText: { color: "white", fontWeight: "bold" },
});
