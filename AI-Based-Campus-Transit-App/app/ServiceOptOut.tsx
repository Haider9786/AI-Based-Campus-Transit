import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { Card, Switch, Button } from "react-native-paper";
import { MaterialIcons } from "@expo/vector-icons";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SERVER_BASE_URL } from '../services/api/networkConfig';
import { Colors, Spacing, BorderRadius, Typography, Shadows } from "./constants/design";

interface ServiceDay {
  date: string;
  day: string;
  fullDate: Date;
  active: boolean;
}

interface RouteInfo {
  route: string;
  pickupTime: string;
  stop: string;
}

export default function ServiceOptOut() {
  const [serviceDays, setServiceDays] = useState<ServiceDay[]>([]);
  const [routeInfo, setRouteInfo] = useState<RouteInfo>({
    route: "",
    pickupTime: "",
    stop: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Generate upcoming days (next 7 days from today, skipping weekends)
  const generateUpcomingDays = (): ServiceDay[] => {
    const days: ServiceDay[] = [];
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < 14; i++) { // Check 14 days to get 7 weekdays
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      const dayOfWeek = date.getDay();
      
      // Skip Saturday (6) and Sunday (0)
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        continue;
      }
      
      const month = date.toLocaleString('en-US', { month: 'short' });
      const dayNum = date.getDate();
      const dayName = dayNames[dayOfWeek];
      
      days.push({
        date: `${month} ${dayNum}`,
        day: dayName,
        fullDate: date,
        active: true, // Default to active
      });
      
      // Stop after 7 weekdays
      if (days.length >= 7) {
        break;
      }
    }
    return days;
  };

  // Fetch student enrollment data
  useEffect(() => {
    fetchStudentData();
  }, []);

  const fetchStudentData = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('token');
      
      const response = await fetch(`${SERVER_BASE_URL}/api/mobile/student/routes`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();
      
      console.log('[ServiceOptOut] Student data:', data);
      
      if (data.success && data.route) {
        setRouteInfo({
          route: data.route.name || data.route.routeName || 'Unknown Route',
          pickupTime: data.route.pickupTime || '8:00 AM',
          stop: data.pickupStop || data.stop || 'Unknown Stop',
        });
        console.log('[ServiceOptOut] Route info set:', {
          route: data.route.name || data.route.routeName,
          pickupStop: data.pickupStop,
          stop: data.stop
        });
      }

      // Generate upcoming days
      const upcomingDays = generateUpcomingDays();
      setServiceDays(upcomingDays);
    } catch (error) {
      console.error('Error fetching student data:', error);
      // Set default values on error
      setRouteInfo({
        route: 'Unknown Route',
        pickupTime: '8:00 AM',
        stop: 'Unknown Stop',
      });
      setServiceDays(generateUpcomingDays());
    } finally {
      setLoading(false);
    }
  };

  const handleToggleDay = (index: number) => {
    const updated = [...serviceDays];
    updated[index].active = !updated[index].active;
    setServiceDays(updated);
  };

  const handleSaveSchedule = async () => {
    try {
      setSaving(true);
      const token = await AsyncStorage.getItem('token');
      
      const scheduleData = serviceDays.map(day => ({
        date: day.fullDate.toISOString(),
        active: day.active,
      }));

      const response = await fetch(`${SERVER_BASE_URL}/api/mobile/student/schedule`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ schedule: scheduleData }),
      });

      const data = await response.json();
      
      if (data.success) {
        alert('Schedule updated successfully! Driver will be notified of any changes.');
      } else {
        alert('Failed to update schedule: ' + (data.message || 'Unknown error'));
      }
    } catch (error) {
      console.error('Error saving schedule:', error);
      alert('Failed to update schedule. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const activeCount = serviceDays.filter((d) => d.active).length;

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Loading schedule...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.header}>Bus Service Schedule</Text>
      <Text style={styles.subHeader}>Manage your daily bus service</Text>

      {/* Route Info Card */}
      <Card style={styles.routeCard}>
        <View style={styles.row}>
          <MaterialIcons name="calendar-month" size={28} color="#2563eb" />
          <View style={{ marginLeft: 10 }}>
            <Text style={styles.cardTitle}>Your Route Information</Text>
            <Text style={styles.infoText}>Route: {routeInfo.route}</Text>
            <Text style={styles.infoText}>Pickup Time: {routeInfo.pickupTime}</Text>
            <Text style={styles.infoText}>Stop: {routeInfo.stop}</Text>
          </View>
        </View>
      </Card>

      {/* Active Days Progress */}
      <Card style={styles.progressCard}>
        <View style={styles.progressRow}>
          <Text style={styles.cardTitle}>Active Days This Week</Text>
          <Text style={styles.progressNumber}>{activeCount} / {serviceDays.length}</Text>
        </View>

        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { width: `${(activeCount / serviceDays.length) * 100}%` },
            ]}
          />
        </View>
      </Card>

      {/* Days List */}
      <Text style={styles.listHeader}>Upcoming Days</Text>

      {serviceDays.map((day, index) => (
        <Card key={index} style={styles.dayCard}>
          <View style={styles.dayRow}>
            <View style={styles.dateBox}>
              <Text style={styles.dateTop}>{day.date.split(" ")[0]}</Text>
              <Text style={styles.dateBottom}>{day.date.split(" ")[1]}</Text>
            </View>

            <View>
              <Text style={styles.dayTitle}>{day.day}</Text>

              <View style={styles.statusRow}>
                {day.active ? (
                  <>
                    <MaterialIcons name="check-circle" size={16} color="green" />
                    <Text style={styles.statusActive}>Taking bus service</Text>
                  </>
                ) : (
                  <>
                    <MaterialIcons name="error-outline" size={16} color="orange" />
                    <Text style={styles.statusInactive}>Not taking bus</Text>
                  </>
                )}
              </View>
            </View>

            <Switch
              value={day.active}
              onValueChange={() => handleToggleDay(index)}
              color="#2563eb"
            />
          </View>
        </Card>
      ))}

      {/* Info Box */}
      <Card style={styles.warningCard}>
        <View style={styles.row}>
          <MaterialIcons name="warning" size={20} color="#b45309" />
          <View style={{ marginLeft: 10 }}>
            <Text style={styles.cardTitle}>Important Information</Text>
            <Text style={styles.warningText}>• Toggle off any day you do not need bus service</Text>
            <Text style={styles.warningText}>• Driver will be notified</Text>
            <Text style={styles.warningText}>• Your stop will be removed for that day</Text>
            <Text style={styles.warningText}>• You can change anytime</Text>
          </View>
        </View>
      </Card>

      {/* Action Buttons */}
      <View style={styles.actionsRow}>
        <Button
          mode="outlined"
          onPress={() => setServiceDays(serviceDays.map(d => ({ ...d, active: true })))}
        >
          Enable All
        </Button>
        <Button
          mode="outlined"
          onPress={() => setServiceDays(serviceDays.map(d => ({ ...d, active: false })))}
        >
          Disable All
        </Button>
      </View>

      {/* Save Button */}
      <Button
        mode="contained"
        onPress={handleSaveSchedule}
        loading={saving}
        disabled={saving}
        style={styles.saveButton}
      >
        Save Schedule
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.lg },
  header: { fontSize: Typography.xl, fontWeight: Typography.semibold, color: Colors.text.primary },
  subHeader: { color: Colors.slate[500], marginBottom: Spacing.md },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", padding: Spacing['2xl'] },
  loadingText: { marginTop: Spacing.md, color: Colors.slate[500] },
  routeCard: { padding: Spacing.lg, backgroundColor: Colors.primary[100], borderRadius: BorderRadius.lg, ...Shadows.sm },
  row: { flexDirection: "row", alignItems: "center" },
  cardTitle: { fontSize: Typography.sm, fontWeight: Typography.semibold, marginBottom: Spacing.xs, color: Colors.text.primary },
  infoText: { fontSize: Typography.sm, color: Colors.slate[600] },
  progressCard: { padding: Spacing.lg, marginTop: Spacing.md, borderRadius: BorderRadius.lg, backgroundColor: Colors.surface, ...Shadows.sm },
  progressRow: { flexDirection: "row", justifyContent: "space-between" },
  progressNumber: { fontSize: Typography.xl, fontWeight: Typography.bold, color: Colors.text.primary },
  progressBar: {
    width: "100%",
    height: 8,
    backgroundColor: Colors.slate[200],
    borderRadius: BorderRadius.md,
    marginTop: Spacing.md,
  },
  progressFill: {
    height: 8,
    backgroundColor: Colors.primary[600],
    borderRadius: BorderRadius.md,
  },
  listHeader: { fontSize: Typography.sm, marginVertical: Spacing.md, fontWeight: Typography.semibold, color: Colors.text.primary },
  dayCard: { padding: Spacing.lg, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.sm },
  dayRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  dateBox: {
    width: 50,
    height: 50,
    backgroundColor: Colors.primary[100],
    justifyContent: "center",
    alignItems: "center",
    borderRadius: BorderRadius.md,
  },
  dateTop: { fontSize: Typography.xs, color: Colors.slate[500] },
  dateBottom: { fontSize: Typography.base, color: Colors.primary[600], fontWeight: Typography.bold },
  dayTitle: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.text.primary },
  statusRow: { flexDirection: "row", alignItems: "center", marginTop: Spacing.xs },
  statusActive: { marginLeft: Spacing.xs, color: Colors.success, fontSize: Typography.xs, fontWeight: Typography.medium },
  statusInactive: { marginLeft: Spacing.xs, color: Colors.warning, fontSize: Typography.xs, fontWeight: Typography.medium },
  warningCard: {
    padding: Spacing.lg,
    backgroundColor: '#fef3c7',
    marginTop: Spacing.md,
    borderRadius: BorderRadius.lg,
    ...Shadows.sm,
  },
  warningText: { fontSize: Typography.xs, color: '#92400e' },
  actionsRow: {
    marginTop: Spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  saveButton: {
    marginTop: Spacing.md,
    backgroundColor: Colors.primary[600],
    borderRadius: BorderRadius.md,
  },
});
