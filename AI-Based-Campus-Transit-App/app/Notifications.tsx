import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, Switch, StyleSheet } from "react-native";
import { Svg, Path } from "react-native-svg";
import { socketService } from "../services/api/socket";

// Card component for React Native
const Card: React.FC<{ children: React.ReactNode; style?: any }> = ({ children, style }) => (
  <View style={[styles.card, style]}>{children}</View>
);

// Badge component for React Native
const Badge: React.FC<{ text: string; style?: any }> = ({ text, style }) => (
  <View style={[styles.badge, style]}>
    <Text style={styles.badgeText}>{text}</Text>
  </View>
);

interface Notification {
  id: string;
  type: "delay" | "arrival" | "info";
  title: string;
  message: string;
  time: string;
  isNew: boolean;
}

const mockNotifications: Notification[] = [
  {
    id: "1",
    type: "arrival",
    title: "Bus Arriving Soon",
    message: "Route A bus will arrive at Dhudihal in 2 minutes",
    time: "2 min ago",
    isNew: true,
  },
  {
    id: "2",
    type: "delay",
    title: "Delay Alert",
    message: "Route C experiencing 5-minute delay due to heavy traffic",
    time: "15 min ago",
    isNew: true,
  },
  {
    id: "3",
    type: "info",
    title: "Schedule Update",
    message: "Route B frequency increased during exam week",
    time: "1 hour ago",
    isNew: false,
  },
];

export function Notifications() {
  const [aiArrival, setAiArrival] = useState(true);
  const [delayAlerts, setDelayAlerts] = useState(true);
  const [routeUpdates, setRouteUpdates] = useState(true);
  const [favoriteRoutes, setFavoriteRoutes] = useState(false);
  const [liveNotifications, setLiveNotifications] = useState<Notification[]>(mockNotifications);

  useEffect(() => {
    const push = (item: Notification) =>
      setLiveNotifications((prev) => [{ ...item, isNew: true }, ...prev].slice(0, 30));

    socketService.onMaintenanceAlerts((data: any[]) => {
      if (!Array.isArray(data) || !data.length) return;
      push({
        id: `ml-maint-${Date.now()}`,
        type: 'info',
        title: 'Maintenance Safety Alert',
        message: `${data.length} buses flagged for maintenance review`,
        time: 'just now',
        isNew: true,
      });
    });

    socketService.onStopSuggestions((data: any[]) => {
      if (!Array.isArray(data) || !data.length) return;
      push({
        id: `ml-stop-${Date.now()}`,
        type: 'arrival',
        title: 'New Main Stops Suggested',
        message: `${data.length} smart stop recommendations are available`,
        time: 'just now',
        isNew: true,
      });
    });

    socketService.onRouteOptimized((data: any) => {
      push({
        id: `ml-route-${Date.now()}`,
        type: 'delay',
        title: 'Route Optimized',
        message: `${data?.routeCode || 'Route'} optimized (${data?.estimatedTotalMinutes || '-'} min ETA)`,
        time: 'just now',
        isNew: true,
      });
    });

    return () => {
      socketService.off('maintenance:alerts');
      socketService.off('stops:suggestions');
      socketService.off('route:optimized');
    };
  }, []);

  const getIconColor = (type: string) => {
    if (type === "arrival") return "#16a34a"; // green
    if (type === "delay") return "#dc2626"; // red
    return "#2563eb"; // blue for info
  };

  const getIconPath = (type: string) => {
    if (type === "arrival")
      return "M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9";
    if (type === "delay")
      return "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z";
    return "M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z";
  };

  return (
    <ScrollView style={{ flex: 1, padding: 16 }}>
      <Text style={styles.sectionTitle}>Notifications</Text>
      <Text style={styles.sectionSubtitle}>Stay updated with bus alerts</Text>

      {/* Notification Settings */}
      <Card style={{ marginBottom: 16 }}>
        <Text style={styles.cardTitle}>Notification Preferences</Text>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>AI Arrival Predictions</Text>
          <Switch value={aiArrival} onValueChange={setAiArrival} />
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Delay Alerts</Text>
          <Switch value={delayAlerts} onValueChange={setDelayAlerts} />
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Route Updates</Text>
          <Switch value={routeUpdates} onValueChange={setRouteUpdates} />
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Favorite Routes Only</Text>
          <Switch value={favoriteRoutes} onValueChange={setFavoriteRoutes} />
        </View>
      </Card>

      {/* Recent Notifications */}
      <Text style={[styles.sectionTitle, { marginBottom: 8 }]}>Recent</Text>
      {liveNotifications.map((notification) => (
        <Card key={notification.id} style={{ marginBottom: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
            <View
              style={[
                styles.iconContainer,
                { backgroundColor: `${getIconColor(notification.type)}33` },
              ]}
            >
              <Svg width={24} height={24} viewBox="0 0 24 24" stroke={getIconColor(notification.type)} fill="none">
                <Path d={getIconPath(notification.type)} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </View>

            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <Text style={styles.notificationTitle}>{notification.title}</Text>
                {notification.isNew && <Badge text="New" />}
              </View>
              <Text style={styles.notificationMessage}>{notification.message}</Text>
              <Text style={styles.notificationTime}>{notification.time}</Text>
            </View>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 10,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 2 },
  sectionSubtitle: { fontSize: 14, color: "#6b7280", marginBottom: 12 },
  cardTitle: { fontSize: 16, fontWeight: "bold", marginBottom: 12 },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  switchLabel: { fontSize: 14, color: "#111827" },
  badge: {
    backgroundColor: "#22c55e",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: { color: "#fff", fontSize: 10, fontWeight: "bold" },
  iconContainer: { width: 40, height: 40, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  notificationTitle: { fontSize: 14, fontWeight: "bold" },
  notificationMessage: { fontSize: 13, color: "#4b5563", marginBottom: 2 },
  notificationTime: { fontSize: 11, color: "#6b7280" },
});
