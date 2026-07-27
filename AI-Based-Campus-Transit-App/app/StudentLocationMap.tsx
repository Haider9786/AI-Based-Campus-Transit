import React, { useState, useEffect, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import Toast from "react-native-toast-message";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { getServerBaseUrl } from "../services/api/networkConfig";
import { socketService } from "../services/api/socket";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { normalizeStopName } from "./constants/khewalStops";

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

export default function StudentLocationMap({ routeId }: { routeId?: string }) {
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  // Fetch students from backend for driver's route
  const fetchStudents = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const SERVER_BASE_URL = getServerBaseUrl();
      const response = await fetch(`${SERVER_BASE_URL}/api/mobile/driver/route-students`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      
      if (data.success && data.students) {
        let mapStudents: any[] = [];
        const activeRouteId = routeId || data.routeId;
        if (activeRouteId) {
          try {
            const mapResponse = await fetch(`${SERVER_BASE_URL}/api/mobile/active-students/${activeRouteId}`);
            const mapData = await mapResponse.json();
            if (mapData.success) {
              mapStudents = mapData.students || [];
            }
          } catch (mapError) {
            console.error('[StudentLocationMap] Error fetching map students:', mapError);
          }
        }

        const mapById = new Map(mapStudents.map((student: any) => [student.id, student]));

        const transformedStudents = data.students.map((student: any) => {
          const studentId = student._id || student.id;
          const mapStudent = mapById.get(studentId);
          return {
            id: studentId,
            name: student.name,
            route: student.routeId || 'Unknown',
            stop: normalizeStopName(student.stop || 'Not selected'),
            location: {
              lat: mapStudent?.lat ?? 32.935206,
              lng: mapStudent?.lng ?? 72.861213,
              address: student.address || 'Unknown address',
            },
            stopName: normalizeStopName(student.stop || 'Not selected'),
            estimatedPickup: "Not available",
            status: student.status || "waiting",
            distance: mapStudent ? "Live" : "Not available",
          };
        });
        setStudents(transformedStudents);
      } else {
        setStudents([]);
      }
    } catch (error) {
      console.error('Error fetching students:', error);
      setStudents([]);
    } finally {
      setLoading(false);
    }
  }, [routeId]);

  // Initial fetch
  useEffect(() => {
    fetchStudents();
    
    // Auto-refresh every 30 seconds to catch any missed updates
    const refreshInterval = setInterval(() => {
      fetchStudents();
    }, 30000);
    
    return () => clearInterval(refreshInterval);
  }, [fetchStudents]);

  // Socket connection for real-time updates
  useEffect(() => {
    const setupSocket = async () => {
      try {
        const token = await AsyncStorage.getItem('token');
        if (!token) return;

        // Get user info from token
        const userType = 'driver';
        const userId = await AsyncStorage.getItem('userId');
        
        if (userId) {
          await socketService.connect(userType, userId);
          setIsConnected(socketService.isConnected);
          console.log('[StudentLocationMap] Socket connected');
        }
      } catch (err) {
        console.error('[StudentLocationMap] Socket connection error:', err);
      }
    };

    setupSocket();

    return () => {
      socketService.off('student:status:updated');
      socketService.off('student:schedule:updated');
    };
  }, []);

  // Listen for real-time student status updates
  useEffect(() => {
    if (!isConnected) return;

    // Listen for student boarding updates (QR scan)
    socketService.onStudentStatusUpdated((data) => {
      console.log('[StudentLocationMap] Student status updated:', data);
      if (data.studentId && data.status) {
        setStudents((prev) => 
          prev.map((s) => 
            s.id === data.studentId.toString() 
              ? { ...s, status: data.status } 
              : s
          )
        );
      }
    });

    // Listen for student schedule updates (opt-out)
    socketService.onStudentScheduleUpdated((data) => {
      console.log('[StudentLocationMap] Student schedule updated:', data);
      if (data.studentId && data.optedOutDays?.length > 0) {
        setStudents((prev) => 
          prev.map((s) => 
            s.id === data.studentId.toString() 
              ? { ...s, status: 'opted-out' } 
              : s
          )
        );
      }
    });

    return () => {
      socketService.off('student:status:updated');
      socketService.off('student:schedule:updated');
    };
  }, [isConnected]);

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
    <ScrollView style={{ padding: 16, paddingBottom: 100 }}>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View>
          <Text style={styles.heading}>Student Locations</Text>
          <Text style={styles.subtext}>Live tracking of students</Text>
        </View>
        <TouchableOpacity onPress={fetchStudents} disabled={loading}>
          <Ionicons name="refresh" size={24} color={loading ? '#94a3b8' : '#2563eb'} />
        </TouchableOpacity>
      </View>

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

          {/* Student List */}
          <Text style={styles.listTitle}>All Students</Text>

          {students.length === 0 && !loading && (
            <View style={styles.emptyCard}>
              <Ionicons name="calendar-outline" size={40} color="#94a3b8" />
              <Text style={styles.emptyText}>No students for today</Text>
              <Text style={styles.emptySubtext}>
                Students must toggle ON in their Schedule tab to appear here
              </Text>
            </View>
          )}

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

  emptyCard: {
    backgroundColor: "#f8fafc",
    padding: 24,
    borderRadius: 12,
    alignItems: "center",
    marginVertical: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  emptyText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#64748b",
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 13,
    color: "#94a3b8",
    marginTop: 6,
    textAlign: "center",
  },
});
