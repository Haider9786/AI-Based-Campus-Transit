import { View, Text, TouchableOpacity, StyleSheet } from "react-native";

export default function SOSScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Emergency SOS</Text>

      <TouchableOpacity style={styles.sosButton}>
        <Text style={styles.sosText}>SEND SOS ALERT</Text>
      </TouchableOpacity>

      <Text style={styles.note}>
        This will notify administration & security
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, alignItems: "center" },
  title: { fontSize: 18, fontWeight: "bold", marginBottom: 20 },
  sosButton: {
    backgroundColor: "#dc2626",
    padding: 16,
    borderRadius: 10,
    width: "100%",
  },
  sosText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "bold",
  },
  note: { marginTop: 10, color: "#64748b" },
});
