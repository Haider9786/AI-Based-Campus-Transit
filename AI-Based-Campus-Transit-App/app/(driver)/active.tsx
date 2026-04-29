import { View, Text, TouchableOpacity } from "react-native";
import { useState } from "react";

export default function ActiveScreen() {
  const [isOnDuty, setIsOnDuty] = useState(false);

  return (
    <View style={{ padding: 16 }}>
      <Text style={{ fontSize: 18, fontWeight: "bold" }}>
        Duty Status
      </Text>

      <TouchableOpacity
        onPress={() => setIsOnDuty(!isOnDuty)}
        style={{
          backgroundColor: isOnDuty ? "#ef4444" : "#22c55e",
          padding: 12,
          marginTop: 10,
          borderRadius: 6,
        }}
      >
        <Text style={{ color: "#fff", textAlign: "center" }}>
          {isOnDuty ? "End Shift" : "Start Shift"}
        </Text>
      </TouchableOpacity>

      <Text style={{ marginTop: 10 }}>
        Status: {isOnDuty ? "On Duty" : "Off Duty"}
      </Text>
    </View>
  );
}
