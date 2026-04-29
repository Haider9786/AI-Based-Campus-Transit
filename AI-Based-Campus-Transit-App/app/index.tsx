import { useEffect } from "react";
import { useRouter } from "expo-router";
import { useAuth } from "../services/context/AuthContext";
import AuthScreen from "./_AuthScreen";
import { View, ActivityIndicator, Text } from "react-native";

export default function Index() {
  const { isAuthenticated, loading, user } = useAuth();
  const router = useRouter();

  console.log('[Index] Auth state:', { isAuthenticated, loading, hasUser: !!user });

  // Redirect if authenticated
  useEffect(() => {
    if (!loading && isAuthenticated && user) {
      const isStudent = user.rollNo !== undefined;
      router.replace(isStudent ? "/StudentDashboard" : "/DriverDashboard");
    }
  }, [loading, isAuthenticated, user]);

  // Show loading while checking auth state
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#f8fafc" }}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={{ marginTop: 16, color: "#64748b" }}>Loading...</Text>
      </View>
    );
  }

  // Show AuthScreen when not authenticated
  return <AuthScreen />;
}
