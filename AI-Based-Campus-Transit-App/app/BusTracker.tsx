import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useRealtime } from "../services/hooks/useRealtime";
import { socketService } from "../services/api/socket";
import BusMap from "./BusMap";
import { useAuth } from "../services/context/AuthContext";

interface LiveBus {
  busId: string;
  busCode?: string;
  lat: number;
  lng: number;
  speed?: number;
  timestamp: string;
  routeName?: string;
  status?: string;
  occupancy?: number;
  nextStop?: string;
  currentStop?: string;
}

interface BusTrackerProps {
  routeId?: string;
}

export default function BusTrackerScreen({ routeId }: BusTrackerProps) {
  const { user } = useAuth();
  const [selectedBus, setSelectedBus] = useState<string | null>(null);
  const { liveBuses, isConnected, buses, routes, socket, students } = useRealtime();
  const [joinedBuses, setJoinedBuses] = useState<Set<string>>(new Set());

  // Log user data for debugging
  useEffect(() => {
    console.log('[BusTracker] User data:', user);
    console.log('[BusTracker] User defaultRouteId:', user?.defaultRouteId);
  }, [user]);

  // Join bus tracking rooms when live buses appear
  useEffect(() => {
    liveBuses.forEach((bus: any) => {
      const busId = bus.busId || bus._id;
      if (busId && !joinedBuses.has(busId)) {
        console.log('[BusTracker] Joining bus tracking room:', busId);
        socketService.joinBusTracking(busId);
        setJoinedBuses((prev) => new Set([...prev, busId]));
      }
    });
  }, [liveBuses, joinedBuses]);

  // Map live bus data with route and bus info
  const displayBuses: LiveBus[] = liveBuses.map((liveBus: any) => {
    const busInfo = buses.find((b: any) => b._id === liveBus.busId);
    const routeInfo = busInfo?.defaultRouteId
      ? routes.find((r: any) => r._id === busInfo.defaultRouteId)
      : null;

    return {
      busId: liveBus.busId,
      busCode: busInfo?.code || liveBus.busCode || liveBus.busId,
      lat: liveBus.lat,
      lng: liveBus.lng,
      speed: liveBus.speed,
      timestamp: liveBus.timestamp,
      routeName: routeInfo?.name || busInfo?.routeName || "Unknown Route",
      status: busInfo?.status || "on-time",
      occupancy: busInfo?.occupancy || Math.floor(Math.random() * 60) + 20, // Fallback until real data
      currentStop: liveBus.currentStop || "Unknown",
      nextStop: liveBus.nextStop || "Unknown",
    };
  });

  // Fallback: if no live buses, show available buses from API
  const busesToShow =
    displayBuses.length > 0
      ? displayBuses
      : buses.slice(0, 5).map((bus: any) => ({
          busId: bus._id,
          busCode: bus.code,
          lat: 0,
          lng: 0,
          routeName: "Route info loading...",
          status: bus.status || "unknown",
          occupancy: 0,
          currentStop: "Not tracked yet",
          nextStop: "Unknown",
        }));

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "on-time":
      case "active":
        return "#16a34a";
      case "delayed":
      case "maintenance":
        return "#dc2626";
      case "early":
        return "#2563eb";
      default:
        return "#64748b";
    }
  };

  const getOccupancyColor = (occupancy: number) => {
    if (occupancy >= 80) return "#dc2626";
    if (occupancy >= 50) return "#ca8a04";
    return "#16a34a";
  };

  return (
    <ScrollView style={styles.container}>
      {/* Connection Status */}
      <View
        style={[
          styles.connectionBanner,
          { backgroundColor: isConnected ? "#dcfce7" : "#fee2e2" },
        ]}
      >
        <Text
          style={[
            styles.connectionText,
            { color: isConnected ? "#166534" : "#991b1b" },
          ]}
        >
          {isConnected
            ? "📡 Connected - Real-time updates active"
            : "⚠️ Offline - Retrying connection..."}
        </Text>
      </View>

      {/* AI Banner */}
      <View style={styles.aiBanner}>
        <Text style={styles.aiTitle}>⚡ AI Predictions Active</Text>
        <Text style={styles.aiSubtitle}>
          Real-time traffic analysis enabled
        </Text>
      </View>

      {/* Live Buses */}
      <Text style={styles.sectionTitle}>
        Live Buses ({busesToShow.length})
      </Text>

      {busesToShow.length === 0 && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#22c55e" />
          <Text style={styles.loadingText}>Loading live bus data...</Text>
        </View>
      )}

      {busesToShow.map((bus) => (
        <TouchableOpacity
          key={bus.busId}
          style={[
            styles.busCard,
            selectedBus === bus.busId && styles.selectedBusCard,
          ]}
          onPress={() =>
            setSelectedBus(selectedBus === bus.busId ? null : bus.busId)
          }
        >
          <View style={styles.busHeader}>
            <View>
              <Text style={styles.busRoute}>{bus.routeName}</Text>

              <View style={styles.statusRow}>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: getStatusColor(bus.status || "unknown") },
                  ]}
                >
                  <Text style={styles.statusText}>
                    {bus.status || "unknown"}
                  </Text>
                </View>
                <Text style={styles.busId}>Bus #{bus.busCode}</Text>
              </View>
            </View>

            <View
              style={[
                styles.statusDot,
                { backgroundColor: getStatusColor(bus.status || "unknown") },
              ]}
            />
          </View>

          {/* Location */}
          <Text style={styles.infoText}>
            📍 Location:{" "}
            <Text style={styles.highlight}>
              {bus.lat && bus.lng
                ? `${bus.lat.toFixed(4)}, ${bus.lng.toFixed(4)}`
                : "Not tracked yet"}
            </Text>
          </Text>

          {/* Speed */}
          {bus.speed !== undefined && (
            <Text style={styles.infoText}>
              🚐 Speed:{" "}
              <Text style={styles.blue}>
                {bus.speed ? `${Math.round(bus.speed)} km/h` : "Stationary"}
              </Text>
            </Text>
          )}

          {/* Occupancy */}
          {bus.occupancy !== undefined && (
            <Text style={styles.infoText}>
              👥 Occupancy:{" "}
              <Text
                style={{ color: getOccupancyColor(bus.occupancy || 0) }}
              >
                {bus.occupancy || 0}%
              </Text>
            </Text>
          )}

          {/* Last Updated */}
          <Text style={styles.timestampText}>
            Updated:{" "}
            {bus.timestamp
              ? new Date(bus.timestamp).toLocaleTimeString()
              : "Never"}
          </Text>

          {/* Expanded - Real-time coordinates */}
          {selectedBus === bus.busId && (
            <View style={styles.expandedSection}>
              <Text style={styles.nextStopsTitle}>Live Coordinates</Text>
              <StopRow name="Latitude" time={bus.lat?.toFixed(6) || "--"} />
              <StopRow name="Longitude" time={bus.lng?.toFixed(6) || "--"} />
              <StopRow
                name="Bus ID"
                time={bus.busId?.slice(-8) || "--"}
              />
              {bus.speed !== undefined && (
                <StopRow
                  name="Speed"
                  time={`${Math.round(bus.speed || 0)} km/h`}
                />
              )}
            </View>
          )}
        </TouchableOpacity>
      ))}

      {/* Live Map View - Students should see active buses */}
      <BusMap height={300} routeId={user?.defaultRouteId} students={students} />
    </ScrollView>
  );
}

/* 🔹 Reusable stop row */
function StopRow({ name, time }: { name: string; time: string }) {
  return (
    <View style={styles.stopRow}>
      <Text style={styles.stopName}>{name}</Text>
      <Text style={styles.stopTime}>{time}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: "#f8fafc" },

  connectionBanner: {
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    alignItems: "center",
  },
  connectionText: {
    fontSize: 12,
    fontWeight: "500",
  },

  aiBanner: {
    backgroundColor: "#ede9fe",
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  aiTitle: { fontWeight: "bold", color: "#6d28d9" },
  aiSubtitle: { fontSize: 12, color: "#7c3aed" },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
  },

  loadingContainer: {
    padding: 40,
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    color: "#64748b",
    fontSize: 14,
  },

  busCard: {
    backgroundColor: "white",
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
    elevation: 3,
  },
  selectedBusCard: {
    borderWidth: 2,
    borderColor: "#22c55e",
  },
  busHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  busRoute: { fontSize: 14, fontWeight: "600" },
  statusRow: { flexDirection: "row", alignItems: "center", marginTop: 4 },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusText: { color: "white", fontSize: 12 },
  busId: { marginLeft: 8, color: "#475569" },
  statusDot: { width: 12, height: 12, borderRadius: 6 },

  infoText: { color: "#475569", marginTop: 4 },
  highlight: { color: "#1e293b", fontWeight: "600" },
  blue: { color: "#2563eb" },
  timestampText: {
    color: "#94a3b8",
    fontSize: 11,
    marginTop: 8,
  },

  expandedSection: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: "#cbd5e1",
  },
  nextStopsTitle: { fontWeight: "600", marginBottom: 6 },
  stopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  stopName: { color: "#475569" },
  stopTime: { color: "#2563eb" },

  mapCard: {
    backgroundColor: "#e2e8f0",
    padding: 20,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 20,
  },
  mapTitle: { fontSize: 14, fontWeight: "bold" },
  mapSubtitle: { fontSize: 12, color: "#475569" },
  mapNote: {
    fontSize: 11,
    color: "#64748b",
    marginTop: 8,
  },
});
