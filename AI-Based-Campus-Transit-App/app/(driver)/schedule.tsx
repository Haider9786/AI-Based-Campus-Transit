import { View, Text, StyleSheet } from "react-native";

export default function ScheduleScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Bus Schedule</Text>

      <View style={styles.card}>
        <Text style={styles.route}>🚌 Route A – Main Campus</Text>
        <Text>Start Time: 7:30 AM</Text>
        <Text>End Time: 5:00 PM</Text>
        <Text>Status: Active</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.route}>🚌 Route B – North Campus</Text>
        <Text>Start Time: 8:00 AM</Text>
        <Text>End Time: 4:30 PM</Text>
        <Text>Status: Standby</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.route}>🚌 Route C – South Campus</Text>
        <Text>Start Time: 9:00 AM</Text>
        <Text>End Time: 6:00 PM</Text>
        <Text>Status: Delayed</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: "#f8fafc",
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
  },
  card: {
    backgroundColor: "#ffffff",
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    elevation: 2,
  },
  route: {
    fontWeight: "bold",
    marginBottom: 6,
  },
});
