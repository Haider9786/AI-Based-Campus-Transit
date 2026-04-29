import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { CameraView, useCameraPermissions, BarcodeScanningResult } from 'expo-camera';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SERVER_BASE_URL } from '../services/api/networkConfig';
import ProfileHeader from '../components/ProfileHeader';

interface StudentInfo {
  id: string;
  name: string;
  email: string;
  rollNo: string;
  paymentVerified: boolean;
  feeStatus: string;
}

export default function DriverQRScanner() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [studentInfo, setStudentInfo] = useState<StudentInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(true);
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationPermission, setLocationPermission] = useState<boolean | null>(null);

  // Request location permission on mount
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocationPermission(status === 'granted');
      if (status === 'granted') {
        const currentLocation = await Location.getCurrentPositionAsync({});
        setLocation({
          latitude: currentLocation.coords.latitude,
          longitude: currentLocation.coords.longitude,
        });
      }
    })();
  }, []);

  if (!permission) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <View style={styles.permissionContainer}>
          <Ionicons name="camera-outline" size={64} color="#94a3b8" />
          <Text style={styles.permissionTitle}>Camera Permission Required</Text>
          <Text style={styles.permissionText}>
            We need camera permission to scan student QR codes for verification.
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const getCurrentLocation = async () => {
    try {
      const currentLocation = await Location.getCurrentPositionAsync({});
      return {
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      };
    } catch (error) {
      console.error('[QR Scanner] Error getting location:', error);
      return null;
    }
  };

  const handleBarCodeScanned = async (result: BarcodeScanningResult) => {
    if (scanned || !scanning) return;

    setScanned(true);
    setScanning(false);
    setLoading(true);

    try {
      console.log('[QR Scanner] Raw QR data:', result.data);

      // Get current location
      const currentLocation = await getCurrentLocation();
      console.log('[QR Scanner] Current location:', currentLocation);

      let qrData;
      try {
        qrData = JSON.parse(result.data);
      } catch (parseError) {
        console.error('[QR Scanner] JSON parse error:', parseError);
        Alert.alert('Invalid QR Code', 'QR code is not in valid JSON format');
        setScanned(false);
        return;
      }

      console.log('[QR Scanner] Parsed QR data:', qrData);

      if (!qrData.id) {
        console.error('[QR Scanner] Missing student ID in QR data');
        Alert.alert('Invalid QR Code', 'QR code is missing student ID');
        setScanned(false);
        return;
      }

      // Verify student with backend
      const token = await AsyncStorage.getItem('token');
      console.log('[QR Scanner] Token found:', token ? 'yes' : 'no');
      console.log('[QR Scanner] Server URL:', SERVER_BASE_URL);
      console.log('[QR Scanner] Request body:', {
        studentId: qrData.id,
        studentName: qrData.name,
        studentEmail: qrData.email,
        location: currentLocation,
      });

      // Create abort controller for timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

      const response = await fetch(`${SERVER_BASE_URL}/api/mobile/verify-student`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          studentId: qrData.id,
          studentName: qrData.name,
          studentEmail: qrData.email,
          location: currentLocation,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      console.log('[QR Scanner] Response status:', response.status);
      
      const data = await response.json();
      console.log('[QR Scanner] Response data:', data);

      if (response.ok) {
        setStudentInfo(data.student);
        Alert.alert(
          'Student Verified',
          `${data.student.name} has been verified successfully!`,
          [{ text: 'OK', onPress: () => setScanned(false) }]
        );
      } else {
        Alert.alert('Verification Failed', data.message || 'Student not found or invalid QR code');
        setScanned(false);
      }
    } catch (error) {
      console.error('[QR Scanner] Error:', error);
      
      // Handle specific network errors
      if (error.name === 'AbortError') {
        Alert.alert('Request Timeout', 'Server took too long to respond. Please check your network connection and try again.');
      } else if (error.message && error.message.includes('Network request failed')) {
        Alert.alert(
          'Network Error',
          'Cannot connect to server. Please check:\n\n1. Server is running on ' + SERVER_BASE_URL + '\n2. Device and server are on same network\n3. Firewall is not blocking the connection',
          [{ text: 'OK', onPress: () => setScanned(false) }]
        );
      } else {
        Alert.alert('Error', `Failed to verify student: ${error.message || 'Unknown error'}`);
      }
      setScanned(false);
    } finally {
      setLoading(false);
      setScanning(true);
    }
  };

  const resetScanner = () => {
    setScanned(false);
    setStudentInfo(null);
    setScanning(true);
  };

  return (
    <View style={styles.container}>
      {/* Profile Header */}
      <ProfileHeader userType="driver" />

      {!scanning && studentInfo ? (
        <ScrollView style={styles.resultContainer}>
          <View style={styles.resultCard}>
            <Ionicons name="checkmark-circle" size={64} color="#22c55e" />
            <Text style={styles.resultTitle}>Student Verified</Text>
            
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Name:</Text>
              <Text style={styles.infoValue}>{studentInfo.name}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Roll No:</Text>
              <Text style={styles.infoValue}>{studentInfo.rollNo}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Email:</Text>
              <Text style={styles.infoValue}>{studentInfo.email}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Payment Status:</Text>
              <Text style={[styles.infoValue, { color: studentInfo.paymentVerified ? '#22c55e' : '#ef4444' }]}>
                {studentInfo.paymentVerified ? 'Verified' : 'Pending'}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Fee Status:</Text>
              <Text style={styles.infoValue}>{studentInfo.feeStatus}</Text>
            </View>

            <TouchableOpacity style={styles.resetButton} onPress={resetScanner}>
              <Ionicons name="refresh" size={20} color="white" />
              <Text style={styles.resetButtonText}>Scan Another Student</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        <>
          <View style={styles.cameraContainer}>
            <CameraView
              style={styles.camera}
              onBarcodeScanned={handleBarCodeScanned}
              barcodeScannerSettings={{
                barcodeTypes: ['qr'],
              }}
            >
              <View style={styles.overlay}>
                <View style={styles.scanFrame}>
                  <Ionicons name="qr-code-outline" size={48} color="rgba(255, 255, 255, 0.8)" />
                  <Text style={styles.scanText}>Align QR code within frame</Text>
                </View>
              </View>
            </CameraView>

            {loading && (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#2563eb" />
                <Text style={styles.loadingText}>Verifying student...</Text>
              </View>
            )}
          </View>

          <View style={styles.instructions}>
            <Text style={styles.instructionsTitle}>How to Use</Text>
            <Text style={styles.instructionsText}>
              • Point camera at student's QR code
            </Text>
            <Text style={styles.instructionsText}>
              • Wait for automatic scan
            </Text>
            <Text style={styles.instructionsText}>
              • Student information will appear after verification
            </Text>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f1f5f9',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  permissionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginTop: 16,
  },
  permissionText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  permissionButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 24,
  },
  permissionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  scanFrame: {
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 16,
    padding: 48,
    width: '80%',
  },
  scanText: {
    color: 'white',
    fontSize: 14,
    marginTop: 12,
    fontWeight: '500',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: 'white',
    fontSize: 16,
    marginTop: 12,
  },
  resultContainer: {
    flex: 1,
    padding: 16,
  },
  resultCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  resultTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    marginTop: 16,
    marginBottom: 24,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  infoLabel: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    color: '#1e293b',
    fontWeight: '600',
  },
  resetButton: {
    backgroundColor: '#2563eb',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 24,
    gap: 8,
  },
  resetButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  instructions: {
    backgroundColor: 'white',
    padding: 16,
    margin: 16,
    borderRadius: 12,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 12,
  },
  instructionsText: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
  },
});
