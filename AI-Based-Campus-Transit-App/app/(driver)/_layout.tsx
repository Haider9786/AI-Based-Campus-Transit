import { Tabs } from "expo-router";
import { Svg, Path } from "react-native-svg";

export default function DriverTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#22c55e",
      }}
    >
      <Tabs.Screen name="active" options={{ title: "Active" }} />
      <Tabs.Screen name="schedule" options={{ title: "Schedule" }} />
      <Tabs.Screen name="passengers" options={{ title: "Passengers" }} />
      <Tabs.Screen name="bus" options={{ title: "Bus" }} />
      <Tabs.Screen name="locations" options={{ title: "Locations" }} />
      <Tabs.Screen name="sos" options={{ title: "SOS" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
