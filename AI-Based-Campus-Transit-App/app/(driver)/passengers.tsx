import { View, Text, StyleSheet } from "react-native";

export default function PassengersScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Passengers</Text>

      <View style={styles.card}>
        <Text>Total Passengers: 38</Text>
        <Text>Seats Available: 7</Text>
        <Text>Standing: No</Text>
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
