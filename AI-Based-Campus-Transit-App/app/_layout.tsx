import { Stack } from "expo-router";
import { AuthProvider } from "../services/context/AuthContext";
import Toast from "react-native-toast-message";

export default function Layout() {
  return (
    <AuthProvider>
      <Stack screenOptions={{
        headerShown: false,
        gestureEnabled: false,
        animation: 'none',
        orientation: 'portrait'
      }} />
      <Toast />
    </AuthProvider>
  );
}
