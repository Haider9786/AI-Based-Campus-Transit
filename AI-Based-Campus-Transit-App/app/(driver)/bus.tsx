import { View, Text, StyleSheet } from "react-native";

export default function BusScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Bus Details</Text>

      <View style={styles.card}>
        <Text>Bus Number: BUS-12</Text>
        <Text>Route: Main Campus → City</Text>
        <Text>Status: Active</Text>
        <Text>Capacity: 45 Students</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  title: { fontSize: 18, fontWeight: "bold", marginBottom: 10 },
  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 8,
    elevation: 2,
  },
});
