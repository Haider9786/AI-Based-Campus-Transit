import { View, Text, StyleSheet } from "react-native";

export default function LocationsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Student Locations</Text>

      <View style={styles.card}>
        <Text>📍 Engineering Block</Text>
        <Text>📍 Library</Text>
        <Text>📍 Hostel Area</Text>
        <Text>📍 Main Gate</Text>
      </View>

      <Text style={styles.note}>Live map integration coming soon</Text>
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
  note: { marginTop: 10, color: "#64748b" },
});
