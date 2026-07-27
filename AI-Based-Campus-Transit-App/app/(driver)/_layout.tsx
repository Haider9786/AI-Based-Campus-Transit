import { Tabs } from "expo-router";

const hiddenTab = { href: null } as const;  // Move `as const` to the object level

export default function DriverTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#22c55e",
        tabBarStyle: { display: "none" },
      }}
    >
      <Tabs.Screen name="active" options={hiddenTab} />
      <Tabs.Screen name="schedule" options={hiddenTab} />
      <Tabs.Screen name="passengers" options={hiddenTab} />
      <Tabs.Screen name="bus" options={hiddenTab} />
      <Tabs.Screen name="locations" options={hiddenTab} />
      <Tabs.Screen name="sos" options={hiddenTab} />
      <Tabs.Screen name="profile" options={hiddenTab} />
      <Tabs.Screen name="route-details" options={hiddenTab} />
      <Tabs.Screen name="contact-admin" options={hiddenTab} />
    </Tabs>
  );
}