import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { Card, Switch, Button } from "react-native-paper";
import { MaterialIcons } from "@expo/vector-icons";

interface ServiceDay {
  date: string;
  day: string;
  active: boolean;
}

export default function ServiceOptOut() {
  const [serviceDays, setServiceDays] = useState<ServiceDay[]>([
    { date: "Nov 26", day: "Tuesday", active: true },
    { date: "Nov 27", day: "Wednesday", active: true },
    { date: "Nov 28", day: "Thursday", active: true },
    { date: "Nov 29", day: "Friday", active: true },
    { date: "Nov 30", day: "Saturday", active: true },
  ]);

  const [routeInfo] = useState({
    route: "Dhudihal",
    pickupTime: "8:15 AM",
    stop: "Dhudihal Main Stop",
  });

  const handleToggleDay = (index: number) => {
    const updated = [...serviceDays];
    updated[index].active = !updated[index].active;
    setServiceDays(updated);
  };

  const activeCount = serviceDays.filter((d) => d.active).length;

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.header}>Bus Service Schedule</Text>
      <Text style={styles.subHeader}>Manage your daily bus service</Text>

      {/* Route Info Card */}
      <Card style={styles.routeCard}>
        <View style={styles.row}>
          <MaterialIcons name="calendar-month" size={28} color="#2563eb" />
          <View style={{ marginLeft: 10 }}>
            <Text style={styles.cardTitle}>Your Route Information</Text>
            <Text style={styles.infoText}>Route: {routeInfo.route}</Text>
            <Text style={styles.infoText}>Pickup Time: {routeInfo.pickupTime}</Text>
            <Text style={styles.infoText}>Stop: {routeInfo.stop}</Text>
          </View>
        </View>
      </Card>

      {/* Active Days Progress */}
      <Card style={styles.progressCard}>
        <View style={styles.progressRow}>
          <Text style={styles.cardTitle}>Active Days This Week</Text>
          <Text style={styles.progressNumber}>{activeCount} / {serviceDays.length}</Text>
        </View>

        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { width: `${(activeCount / serviceDays.length) * 100}%` },
            ]}
          />
        </View>
      </Card>

      {/* Days List */}
      <Text style={styles.listHeader}>Upcoming Days</Text>

      {serviceDays.map((day, index) => (
        <Card key={index} style={styles.dayCard}>
          <View style={styles.dayRow}>
            <View style={styles.dateBox}>
              <Text style={styles.dateTop}>{day.date.split(" ")[0]}</Text>
              <Text style={styles.dateBottom}>{day.date.split(" ")[1]}</Text>
            </View>

            <View>
              <Text style={styles.dayTitle}>{day.day}</Text>

              <View style={styles.statusRow}>
                {day.active ? (
                  <>
                    <MaterialIcons name="check-circle" size={16} color="green" />
                    <Text style={styles.statusActive}>Taking bus service</Text>
                  </>
                ) : (
                  <>
                    <MaterialIcons name="error-outline" size={16} color="orange" />
                    <Text style={styles.statusInactive}>Not taking bus</Text>
                  </>
                )}
              </View>
            </View>

            <Switch
              value={day.active}
              onValueChange={() => handleToggleDay(index)}
              color="#2563eb"
            />
          </View>
        </Card>
      ))}

      {/* Info Box */}
      <Card style={styles.warningCard}>
        <View style={styles.row}>
          <MaterialIcons name="warning" size={20} color="#b45309" />
          <View style={{ marginLeft: 10 }}>
            <Text style={styles.cardTitle}>Important Information</Text>
            <Text style={styles.warningText}>• Toggle off any day you do not need bus service</Text>
            <Text style={styles.warningText}>• Driver will be notified</Text>
            <Text style={styles.warningText}>• Your stop will be removed for that day</Text>
            <Text style={styles.warningText}>• You can change anytime</Text>
          </View>
        </View>
      </Card>

      {/* Action Buttons */}
      <View style={styles.actionsRow}>
        <Button
          mode="outlined"
          onPress={() => setServiceDays(serviceDays.map(d => ({ ...d, active: true })))}
        >
          Enable All
        </Button>
        <Button
          mode="outlined"
          onPress={() => setServiceDays(serviceDays.map(d => ({ ...d, active: false })))}
        >
          Disable All
        </Button>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  header: { fontSize: 20, fontWeight: "600" },
  subHeader: { color: "#6b7280", marginBottom: 10 },
  routeCard: { padding: 16, backgroundColor: "#dbeafe" },
  row: { flexDirection: "row", alignItems: "center" },
  cardTitle: { fontSize: 14, fontWeight: "600", marginBottom: 4 },
  infoText: { fontSize: 13, color: "#374151" },
  progressCard: { padding: 16, marginTop: 10 },
  progressRow: { flexDirection: "row", justifyContent: "space-between" },
  progressNumber: { fontSize: 18, fontWeight: "700" },
  progressBar: {
    width: "100%",
    height: 8,
    backgroundColor: "#e5e7eb",
    borderRadius: 5,
    marginTop: 8,
  },
  progressFill: {
    height: 8,
    backgroundColor: "#2563eb",
    borderRadius: 5,
  },
  listHeader: { fontSize: 14, marginVertical: 8, fontWeight: "600" },
  dayCard: { padding: 16 },
  dayRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  dateBox: {
    width: 50,
    height: 50,
    backgroundColor: "#dbeafe",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 8,
  },
  dateTop: { fontSize: 12, color: "#6b7280" },
  dateBottom: { fontSize: 14, color: "#2563eb", fontWeight: "700" },
  dayTitle: { fontSize: 14, fontWeight: "600" },
  statusRow: { flexDirection: "row", alignItems: "center", marginTop: 4 },
  statusActive: { marginLeft: 5, color: "green", fontSize: 12 },
  statusInactive: { marginLeft: 5, color: "orange", fontSize: 12 },
  warningCard: {
    padding: 16,
    backgroundColor: "#fef3c7",
    marginTop: 10,
  },
  warningText: { fontSize: 12, color: "#92400e" },
  actionsRow: {
    marginTop: 15,
    flexDirection: "row",
    justifyContent: "space-between",
  },
});
