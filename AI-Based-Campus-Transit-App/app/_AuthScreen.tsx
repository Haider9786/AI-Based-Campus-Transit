import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Platform,
  ScrollView,
} from "react-native";
import { useAuth } from "../services/context/AuthContext";

// Cross-platform alert
const showAlert = (title: string, message: string) => {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n${message}`);
  } else {
    const { Alert } = require('react-native');
    Alert.alert(title, message);
  }
};

export default function AuthScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [activeTab, setActiveTab] = useState<"login" | "signup">("login");
  const [loading, setLoading] = useState(false);

  // Login
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginRole, setLoginRole] = useState<"student" | "driver">("student");

  // Signup
  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupRole, setSignupRole] = useState<"student" | "driver">("student");
  const [signupId, setSignupId] = useState("");
  const [signupPhone, setSignupPhone] = useState("");
  const [signupDepartment, setSignupDepartment] = useState("");

  const handleSignupNameChange = (value: string) => {
    // Only allow letters and spaces
    setSignupName(value.replace(/[^a-zA-Z\s]/g, ''));
  };

  const handleSignupPhoneChange = (value: string) => {
    // Only allow digits
    setSignupPhone(value.replace(/[^0-9]/g, ''));
  };

  const handleLogin = async () => {
    if (!loginEmail || !loginPassword) {
      showAlert("Error", "Please enter email and password");
      return;
    }

    setLoading(true);
    try {
      await login(loginEmail, loginPassword, loginRole);
      // Navigate to dashboard directly
      if (loginRole === "student") {
        router.replace("/StudentDashboard");
      } else {
        router.replace("/DriverDashboard");
      }
    } catch (error: any) {
      showAlert("Login Failed", error.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async () => {
    if (!signupEmail || !signupPassword || !signupId) {
      showAlert("Error", "Please fill all required fields");
      return;
    }

    setLoading(true);
    try {
      // Import authApi dynamically to avoid circular dependencies
      const { authApi } = await import("../services/api/authApi");
      
      if (signupRole === "student") {
        await authApi.registerStudent({
          name: signupName,
          rollNo: signupId,
          email: signupEmail,
          phone: signupPhone || "+1234567890",
          department: signupDepartment || "Computer Science",
          confirmPassword: signupPassword,
        });
      } else {
        await authApi.registerDriver({
          email: signupEmail,
          phone: signupPhone || "+1234567890",
          licenseNo: signupId,
          confirmPassword: signupPassword,
        });
      }
      
      showAlert("Success", "Account created successfully!");
      setActiveTab("login");
    } catch (error: any) {
      showAlert("Signup Failed", error.message || "Could not create account");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>AI-based Campus Transit</Text>
      <Text style={styles.subtitle}>Smart University Bus System</Text>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "login" && styles.activeTab]}
          onPress={() => setActiveTab("login")}
        >
          <Text style={styles.tabText}>Login</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === "signup" && styles.activeTab]}
          onPress={() => setActiveTab("signup")}
        >
          <Text style={styles.tabText}>Sign Up</Text>
        </TouchableOpacity>
      </View>

      {/* LOGIN */}
      {activeTab === "login" && (
        <View style={styles.form}>
          <Text style={styles.label}>I am a:</Text>
          <View style={styles.roleContainer}>
            <TouchableOpacity
              style={[
                styles.roleButton,
                loginRole === "student" && styles.activeRole,
              ]}
              onPress={() => setLoginRole("student")}
            >
              <Text>Student</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.roleButton,
                loginRole === "driver" && styles.activeRole,
              ]}
              onPress={() => setLoginRole("driver")}
            >
              <Text>Driver</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="your.email@university.edu"
            value={loginEmail}
            onChangeText={setLoginEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter password"
            secureTextEntry
            value={loginPassword}
            onChangeText={setLoginPassword}
          />

          <TouchableOpacity 
            style={[styles.button, loading && styles.buttonDisabled]} 
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Login</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* SIGNUP - Students can signup freely, Drivers are pre-registered */}
      {activeTab === "signup" && (
        <ScrollView style={styles.form}>
          <View style={styles.infoBanner}>
            <Text style={styles.infoText}>
              ⚠️ Drivers are pre-registered by admin. Students can create accounts freely.
            </Text>
          </View>

          <Text style={styles.label}>I am a:</Text>
          <View style={styles.roleContainer}>
            <TouchableOpacity
              style={[
                styles.roleButton,
                signupRole === "student" && styles.activeRole,
              ]}
              onPress={() => setSignupRole("student")}
            >
              <Text>Student</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.roleButton,
                signupRole === "driver" && styles.activeRole,
              ]}
              onPress={() => setSignupRole("driver")}
            >
              <Text>Driver</Text>
            </TouchableOpacity>
          </View>

          {signupRole === "driver" && (
            <View style={[styles.infoBanner, { backgroundColor: '#fee2e2', borderLeftColor: '#ef4444' }]}>
              <Text style={[styles.infoText, { color: '#991b1b' }]}>
                Drivers must be pre-registered by admin. Please contact your administrator.
              </Text>
            </View>
          )}

          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={styles.input}
            placeholder="John Doe"
            value={signupName}
            onChangeText={handleSignupNameChange}
          />

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="your.email@university.edu"
            value={signupEmail}
            onChangeText={setSignupEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Create password"
            secureTextEntry
            value={signupPassword}
            onChangeText={setSignupPassword}
          />

          <Text style={styles.label}>Phone</Text>
          <TextInput
            style={styles.input}
            placeholder="03001234567"
            value={signupPhone}
            onChangeText={handleSignupPhoneChange}
            keyboardType="phone-pad"
            maxLength={11}
          />

          {signupRole === "student" && (
            <>
              <Text style={styles.label}>Department</Text>
              <TextInput
                style={styles.input}
                placeholder="Computer Science"
                value={signupDepartment}
                onChangeText={setSignupDepartment}
              />
            </>
          )}

          <Text style={styles.label}>
            {signupRole === "student" ? "Student ID (Roll No)" : "License Number"}
          </Text>
          <TextInput
            style={styles.input}
            placeholder={signupRole === "student" ? "2024-001234" : "DRV-789"}
            value={signupId}
            onChangeText={setSignupId}
          />

          <TouchableOpacity 
            style={[styles.button, loading && styles.buttonDisabled]} 
            onPress={handleSignup}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Create Account</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      )}

      <Text style={styles.footerText}>
        By continuing, you agree to Terms & Privacy Policy
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f8fafc",
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "center",
  },
  subtitle: {
    textAlign: "center",
    color: "#64748b",
    marginBottom: 20,
  },
  tabContainer: {
    flexDirection: "row",
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    padding: 12,
    alignItems: "center",
    borderBottomWidth: 2,
    borderColor: "#e5e7eb",
  },
  activeTab: {
    borderColor: "#22c55e",
  },
  tabText: {
    fontWeight: "600",
  },
  form: {
    backgroundColor: "#ffffff",
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
    maxHeight: 500,
  },
  input: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 6,
    padding: 10,
    marginBottom: 10,
  },
  button: {
    backgroundColor: "#22c55e",
    padding: 12,
    borderRadius: 6,
    alignItems: "center",
    marginTop: 10,
  },
  buttonDisabled: {
    backgroundColor: "#86efac",
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "bold",
  },
  label: {
    fontWeight: "600",
    marginBottom: 5,
    marginTop: 10,
  },
  roleContainer: {
    flexDirection: "row",
    marginVertical: 10,
  },
  roleButton: {
    flex: 1,
    padding: 10,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    alignItems: "center",
  },
  roleButtonFull: {
    // Full width when only one option
    flex: 1,
  },
  activeRole: {
    backgroundColor: "#dcfce7",
  },
  infoBanner: {
    backgroundColor: "#fef3c7",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: "#f59e0b",
  },
  infoText: {
    color: "#92400e",
    fontSize: 13,
    textAlign: "center",
  },
  footerText: {
    textAlign: "center",
    fontSize: 12,
    color: "#64748b",
    marginTop: 10,
  },
});
