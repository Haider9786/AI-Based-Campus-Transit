import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { router } from "expo-router";

export default function ProfileScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Driver Profile</Text>

      <View style={styles.card}>
        <Text>Name: Ahmad Khan</Text>
        <Text>Driver ID: DR-101</Text>
        <Text>Experience: 5 Years</Text>
      </View>

      <TouchableOpacity
        style={styles.logout}
        onPress={() => router.replace("/")}
      >
        <Text style={{ color: "#fff", textAlign: "center" }}>
          Logout
        </Text>
      </TouchableOpacity>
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
    marginBottom: 20,
  },
  logout: {
    backgroundColor: "#ef4444",
    padding: 12,
    borderRadius: 6,
  },
});
