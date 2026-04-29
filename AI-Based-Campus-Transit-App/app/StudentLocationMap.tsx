import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import Toast from "react-native-toast-message";
import Svg, { Path } from "react-native-svg";
import { Ionicons, MaterialIcons, Entypo } from "@expo/vector-icons";
import { getServerBaseUrl } from "../services/api/networkConfig";

interface Student {
  id: string;
  name: string;
  route: string;
  stop: string;
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  stopName: string;
  estimatedPickup: string;
  status: "waiting" | "onboard" | "opted-out";
  distance: string;
}

const getStatusStyle = (status: string) => ({
  fontSize: 10 as const,
  backgroundColor:
    status === "waiting"
      ? "#bfdbfe"
      : status === "onboard"
      ? "#bbf7d0"
      : "#fed7aa",
  paddingHorizontal: 8,
  paddingVertical: 2,
  borderRadius: 5,
});

export default function StudentLocationMap() {
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch students from backend
  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const SERVER_BASE_URL = getServerBaseUrl();
        const response = await fetch(`${SERVER_BASE_URL}/api/students`);
        const data = await response.json();
        
        if (data.success && data.students) {
          // Transform backend student data to match our interface
          const transformedStudents = data.students.map((student: any) => ({
            id: student._id,
            name: student.name,
            route: student.route || 'Unknown',
            stop: student.stop || 'Not selected',
            location: {
              lat: 32.9366, // Default to University coordinates
              lng: 72.8644,
              address: student.homeAddress || 'Unknown address',
            },
            stopName: student.stop || 'Not selected',
            estimatedPickup: "8:00 AM",
            status: student.paymentVerified ? "waiting" : "opted-out",
            distance: "0 km",
          }));
          setStudents(transformedStudents);
        }
      } catch (error) {
        console.error('Error fetching students:', error);
        // Use mock data as fallback
        setStudents([
          {
            id: "1",
            name: "Sarah Ahmed",
            route: "Dhudial",
            stop: "Mona stop",
            location: {
              lat: 33.6844,
              lng: 73.0479,
              address: "House 42, Street 5, Dhudihal",
            },
            stopName: "Mona stop",
            estimatedPickup: "8:15 AM",
            status: "waiting",
            distance: "2.3 km",
          },
          {
            id: "2",
            name: "Ali Hassan",
            route: "Balkassar",
            stop: "Thoha bhadhur stop",
            location: {
              lat: 33.6912,
              lng: 73.0523,
              address: "Street 12, Balkassar",
            },
            stopName: "Thoha bhadhur stop",
            estimatedPickup: "8:20 AM",
            status: "waiting",
            distance: "3.1 km",
          },
          {
            id: "3",
            name: "Fatima Khan",
            route: "Mulhal Mughlan",
            stop: "Khewal main stop",
            location: {
              lat: 33.6801,
              lng: 73.0445,
              address: "Lane 3, Khewal Area",
            },
            stopName: "Khewal main stop",
            estimatedPickup: "8:25 AM",
            status: "waiting",
            distance: "4.5 km",
          },
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchStudents();
  }, []);

  const handleNavigate = (student: Student) => {
    Toast.show({
      type: "success",
      text1: "Navigation started",
      text2: `Navigating to ${student.location.address}`,
    });
  };

  const handleMarkPickedUp = (studentId: string) => {
    setStudents(
      students.map((s) =>
        s.id === studentId ? { ...s, status: "onboard", distance: "0 km" } : s
      )
    );

    Toast.show({
      type: "success",
      text1: "Student marked onboard",
    });

    setSelectedStudent(null);
  };

  const waiting = students.filter((s) => s.status === "waiting");
  const onboard = students.filter((s) => s.status === "onboard");
  const optedout = students.filter((s) => s.status === "opted-out");

  return (
    <ScrollView style={{ padding: 16 }}>

      <Text style={styles.heading}>Student Locations</Text>
      <Text style={styles.subtext}>Live tracking of students</Text>

      {loading ? (
        <View style={{ padding: 40, alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={{ marginTop: 12, color: '#64748b' }}>Loading students...</Text>
        </View>
      ) : (
        <>
          {/* Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Ionicons name="location" size={18} color="blue" />
              <Text style={styles.statNumber}>{waiting.length}</Text>
              <Text style={styles.statLabel}>Waiting</Text>
            </View>

            <View style={styles.statCard}>
              <Ionicons name="people" size={18} color="green" />
              <Text style={styles.statNumber}>{onboard.length}</Text>
              <Text style={styles.statLabel}>Onboard</Text>
            </View>

            <View style={styles.statCard}>
              <MaterialIcons name="cancel" size={20} color="orange" />
              <Text style={styles.statNumber}>{optedout.length}</Text>
              <Text style={styles.statLabel}>Opted Out</Text>
            </View>
          </View>

          {/* MAP MOCKUP */}
          <View style={styles.mapContainer}>
            <Svg height="100%" width="100%" viewBox="0 0 400 300">
              <Path d="M 0 100 L 400 100" stroke="#aaa" strokeWidth="2" strokeDasharray="10,5" />
              <Path d="M 0 200 L 400 200" stroke="#aaa" strokeWidth="2" strokeDasharray="10,5" />
              <Path d="M 150 0 L 150 300" stroke="#aaa" strokeWidth="2" strokeDasharray="10,5" />
              <Path d="M 300 0 L 300 300" stroke="#aaa" strokeWidth="2" strokeDasharray="10,5" />
            </Svg>

            {/* Bus marker */}
            <View style={styles.busMarker}>
              <Entypo name="bus" size={28} color="white" />
              <Text style={styles.busText}>Your Bus</Text>
            </View>
          </View>

          {/* Student List */}
          <Text style={styles.listTitle}>All Students</Text>

          {students.map((student) => (
            <TouchableOpacity
              key={student.id}
              style={[
                styles.studentCard,
                selectedStudent?.id === student.id && { borderColor: "#3b82f6" },
              ]}
              onPress={() => setSelectedStudent(student)}
            >
              <View style={styles.studentHeader}>
                <Ionicons
                  name="location"
                  size={20}
                  color={
                    student.status === "waiting"
                      ? "blue"
                      : student.status === "onboard"
                      ? "green"
                      : "orange"
                  }
                />

                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.name}>{student.name}</Text>
                  <Text style={styles.address}>{student.location.address}</Text>
                  <Text style={styles.stop}>
                    {student.stopName} • {student.estimatedPickup}
                  </Text>
                </View>

                <Text style={getStatusStyle(student.status)}>
                  {student.status.toUpperCase()}
                </Text>
              </View>

              {student.status === "waiting" && (
                <>
                  <View style={styles.distanceRow}>
                    <Text>Distance from bus:</Text>
                    <Text>{student.distance}</Text>
                  </View>

                  <View style={styles.btnRow}>
                    <TouchableOpacity
                      style={styles.btnOutline}
                      onPress={() => handleNavigate(student)}
                    >
                      <Ionicons name="navigate" size={16} />
                      <Text style={{ marginLeft: 6 }}>Navigate</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.btnPick}
                      onPress={() => handleMarkPickedUp(student.id)}
                    >
                      <Text style={{ color: "white" }}>Mark Picked Up</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </TouchableOpacity>
          ))}
        </>
      )}

      {/* Toast Component */}
      <Toast />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 22, fontWeight: "800", marginBottom: 2 },
  subtext: { fontSize: 13, color: "#666" },

  statsRow: { flexDirection: "row", justifyContent: "space-between", marginVertical: 12 },
  statCard: {
    width: "30%",
    backgroundColor: "#fff",
    padding: 12,
    alignItems: "center",
    borderRadius: 10,
    elevation: 2,
  },
  statNumber: { fontSize: 20, fontWeight: "700", marginTop: 4 },
  statLabel: { fontSize: 12, color: "#666" },

  mapContainer: {
    height: 200,
    backgroundColor: "#e0e7ff",
    marginVertical: 12,
    borderRadius: 10,
    overflow: "hidden",
  },
  busMarker: {
    position: "absolute",
    top: "45%",
    left: "45%",
    backgroundColor: "green",
    padding: 10,
    borderRadius: 50,
    alignItems: "center",
  },
  busText: {
    marginTop: 4,
    color: "white",
    fontSize: 10,
  },

  listTitle: { fontSize: 16, fontWeight: "700", marginTop: 10, marginBottom: 8 },

  studentCard: {
    backgroundColor: "white",
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#ddd",
  },

  studentHeader: { flexDirection: "row", alignItems: "flex-start" },
  name: { fontSize: 15, fontWeight: "700" },
  address: { fontSize: 12, color: "#666" },
  stop: { fontSize: 12, color: "#999", marginTop: 4 },

  distanceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
    paddingLeft: 30,
  },
  btnRow: {
    flexDirection: "row",
    marginTop: 8,
    paddingLeft: 30,
    gap: 10,
  },
  btnOutline: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#888",
    padding: 10,
    borderRadius: 8,
    flexDirection: "row",
    justifyContent: "center",
  },
  btnPick: {
    flex: 1,
    backgroundColor: "green",
    padding: 10,
    borderRadius: 8,
    alignItems: "center",
  },
});
