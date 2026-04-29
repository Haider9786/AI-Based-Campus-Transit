import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, Alert, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SERVER_BASE_URL } from '../services/api/networkConfig';
import { driverApi } from '../services/api/driverApi';
import ProfileHeader from '../components/ProfileHeader';
import { socketService } from '../services/api/socket';

interface BusDetails {
  _id: string;
  code: string;
  numberPlate: string;
  model: string;
  capacity: number;
  status?: string;
  mileageKm?: number;
  fuelLevelPct?: number;
  lastServiceAt?: string;
  nextServiceDueAt?: string;
  serviceIntervals?: {
    oilChange?: number;
    brakeService?: number;
    tireChange?: number;
    engineService?: number;
  };
  lastServiceDates?: {
    oilChange?: string;
    brakeService?: string;
    tireChange?: string;
    engineService?: string;
  };
  monthlyMileage?: {
    year?: number;
    month?: number;
    mileage?: number;
    tripsCompleted?: number;
  };
}

interface MaintenanceAlert {
  _id: string;
  busId: string;
  issue: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: string;
  predictedDueAt: string;
  reportedAt: string;
}

interface PredictiveData {
  healthScore: number;
  predictedNextService: string;
  riskFactors: string[];
}

export default function BPMScreen() {
  const [loading, setLoading] = useState(true);
  const [busDetails, setBusDetails] = useState<BusDetails | null>(null);
  const [maintenanceAlerts, setMaintenanceAlerts] = useState<MaintenanceAlert[]>([]);
  const [predictiveData, setPredictiveData] = useState<PredictiveData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [serviceForm, setServiceForm] = useState({
    serviceType: 'routine',
    description: '',
    mileageAtService: busDetails?.mileageKm || 0,
    cost: '',
    notes: '',
  });
  const [submittingService, setSubmittingService] = useState(false);
  const [serviceLogs, setServiceLogs] = useState<any[]>([]);

  useEffect(() => {
    fetchBPMData();

    // Listen for BPM updates from server
    socketService.on('bpm:update', () => {
      console.log('[BPM] Received bpm:update event, refreshing data...');
      fetchBPMData();
    });

    return () => {
      socketService.off('bpm:update');
    };
  }, []);

  const fetchBPMData = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log('[BPM] Fetching assignment...');
      const assignmentData = await driverApi.getAssignment();
      console.log('[BPM] Assignment response:', assignmentData);

      if (!assignmentData.success || !assignmentData.assignment) {
        setError('No bus assigned. Please contact admin.');
        setLoading(false);
        return;
      }

      // Use bus data from assignment response (already populated)
      const busData = assignmentData.assignment.busId as any;
      console.log('[BPM] Bus data from assignment:', busData);
      setBusDetails(busData);

      // Update service form mileage when bus data loads
      setServiceForm(prev => ({ ...prev, mileageAtService: busData?.mileageKm || 0 }));

      // Fetch service logs
      const token = await AsyncStorage.getItem('token');
      const serviceResponse = await fetch(`${SERVER_BASE_URL}/api/service-logs/my`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (serviceResponse.ok) {
        const logs = await serviceResponse.json();
        setServiceLogs(logs);
      }

      // For now, use empty maintenance alerts since mobile endpoint doesn't exist yet
      // TODO: Create mobile-specific maintenance endpoint
      setMaintenanceAlerts([]);

      // Calculate predictive data using assignment bus data
      const healthScore = calculateHealthScore(busData, []);
      setPredictiveData({
        healthScore,
        predictedNextService: predictNextService(busData),
        riskFactors: identifyRiskFactors(busData, []),
      });

    } catch (err) {
      console.error('[BPM] Error fetching data:', err);
      setError('Failed to load bus data. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const calculateHealthScore = (bus: any, alerts: any[]): number => {
    let score = 100;
    
    // Deduct for high mileage
    if (bus.mileageKm > 100000) score -= 20;
    else if (bus.mileageKm > 50000) score -= 10;

    // Deduct for low fuel
    if (bus.fuelLevelPct < 20) score -= 15;
    else if (bus.fuelLevelPct < 40) score -= 5;

    // Deduct for active maintenance alerts
    const criticalAlerts = alerts.filter((a: any) => a.priority === 'critical').length;
    const highAlerts = alerts.filter((a: any) => a.priority === 'high').length;
    score -= (criticalAlerts * 30) + (highAlerts * 15);

    return Math.max(0, Math.min(100, score));
  };

  const predictNextService = (bus: any): string => {
    const lastService = new Date(bus.lastServiceAt);
    const mileageSinceService = bus.mileageKm - (bus.mileageKmAtLastService || 0);
    const daysSinceService = Math.floor((Date.now() - lastService.getTime()) / (1000 * 60 * 60 * 24));
    
    // Predict next service based on mileage (every 10000 km) or time (every 90 days)
    const mileageBasedDays = Math.max(0, 90 - (mileageSinceService / 10000 * 90));
    const timeBasedDays = Math.max(0, 90 - daysSinceService);
    
    const daysUntilService = Math.min(mileageBasedDays, timeBasedDays);
    const nextServiceDate = new Date();
    nextServiceDate.setDate(nextServiceDate.getDate() + daysUntilService);
    
    return nextServiceDate.toLocaleDateString();
  };

  const identifyRiskFactors = (bus: any, alerts: any[]): string[] => {
    const factors: string[] = [];

    if (bus.fuelLevelPct < 30) factors.push('Low fuel level');
    if (bus.mileageKm > 80000) factors.push('High mileage - service due soon');
    if (alerts.some((a: any) => a.priority === 'critical')) factors.push('Critical maintenance issues');
    if (alerts.some((a: any) => a.priority === 'high')) factors.push('High priority maintenance pending');

    return factors;
  };

  const renderServiceInterval = (serviceName: string, currentKm: number, maxKm: number, lastServiceDate?: string) => {
    const percentage = Math.min((currentKm / maxKm) * 100, 100);
    const isOverdue = currentKm >= maxKm;
    const isWarning = currentKm >= maxKm * 0.8;

    const getStatusColor = () => {
      if (isOverdue) return '#dc2626';
      if (isWarning) return '#f59e0b';
      return '#22c55e';
    };

    const getStatusText = () => {
      if (isOverdue) return 'OVERDUE';
      if (isWarning) return 'DUE SOON';
      return 'OK';
    };

    return (
      <View key={serviceName} style={styles.serviceIntervalItem}>
        <View style={styles.serviceIntervalHeader}>
          <Text style={styles.serviceIntervalName}>{serviceName}</Text>
          <Text style={[styles.serviceIntervalStatus, { color: getStatusColor() }]}>
            {getStatusText()}
          </Text>
        </View>
        <View style={styles.progressBarContainer}>
          <View style={[styles.progressBar, { width: `${percentage}%`, backgroundColor: getStatusColor() }]} />
        </View>
        <View style={styles.serviceIntervalDetails}>
          <Text style={styles.serviceIntervalKm}>{currentKm.toLocaleString()} / {maxKm.toLocaleString()} km</Text>
          {lastServiceDate && (
            <Text style={styles.serviceIntervalLastDate}>
              Last: {new Date(lastServiceDate).toLocaleDateString()}
            </Text>
          )}
        </View>
      </View>
    );
  };

  const submitServiceLog = async () => {
    try {
      setSubmittingService(true);
      const token = await AsyncStorage.getItem('token');

      const response = await fetch(`${SERVER_BASE_URL}/api/service-logs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          busId: busDetails?._id,
          ...serviceForm,
          mileageAtService: Number(serviceForm.mileageAtService),
          cost: serviceForm.cost ? Number(serviceForm.cost) : undefined,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        Alert.alert('Success', 'Service logged successfully');
        setShowServiceModal(false);
        setServiceForm({
          serviceType: 'routine',
          description: '',
          mileageAtService: busDetails?.mileageKm || 0,
          cost: '',
          notes: '',
        });
        fetchBPMData(); // Refresh to show updated service info
      } else {
        Alert.alert('Error', data.message || 'Failed to log service');
      }
    } catch (err) {
      console.error('[BPM] Error logging service:', err);
      Alert.alert('Error', 'Failed to log service. Please check your connection.');
    } finally {
      setSubmittingService(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return '#dc2626';
      case 'high': return '#f59e0b';
      case 'medium': return '#eab308';
      case 'low': return '#22c55e';
      default: return '#64748b';
    }
  };

  const getHealthColor = (score: number) => {
    if (score >= 80) return '#22c55e';
    if (score >= 60) return '#eab308';
    if (score >= 40) return '#f59e0b';
    return '#dc2626';
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Loading Bus Data...</Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={64} color="#ef4444" />
          <Text style={styles.errorTitle}>Error Loading Data</Text>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchBPMData}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Profile Header */}
      <ProfileHeader userType="driver" />

      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Ionicons name="build" size={32} color="#2563eb" />
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>Bus Predictive Maintenance</Text>
              <Text style={styles.headerSubtitle}>Real-time bus health monitoring</Text>
            </View>
          </View>
        </View>

      {/* Bus Details Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>🚌 Bus Details</Text>
          <View style={[styles.statusBadge, { backgroundColor: busDetails?.status === 'active' ? '#dcfce7' : '#fee2e2' }]}>
            <Text style={[styles.statusText, { color: busDetails?.status === 'active' ? '#166534' : '#991b1b' }]}>
              {busDetails?.status?.toUpperCase() || 'UNKNOWN'}
            </Text>
          </View>
        </View>
        
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="pricetag" size={18} color="#64748b" />
            <Text style={styles.detailLabel}>Bus Code:</Text>
            <Text style={styles.detailValue}>{busDetails?.code || 'N/A'}</Text>
          </View>
        </View>
        
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="id-card" size={18} color="#64748b" />
            <Text style={styles.detailLabel}>Number Plate:</Text>
            <Text style={styles.detailValue}>{busDetails?.numberPlate || 'N/A'}</Text>
          </View>
        </View>
        
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="car" size={18} color="#64748b" />
            <Text style={styles.detailLabel}>Model:</Text>
            <Text style={styles.detailValue}>{busDetails?.model || 'N/A'}</Text>
          </View>
        </View>
        
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="people" size={18} color="#64748b" />
            <Text style={styles.detailLabel}>Capacity:</Text>
            <Text style={styles.detailValue}>{busDetails?.capacity || 0} seats</Text>
          </View>
        </View>
        
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="speedometer" size={18} color="#64748b" />
            <Text style={styles.detailLabel}>Mileage:</Text>
            <Text style={styles.detailValue}>{busDetails?.mileageKm?.toLocaleString() || 0} km</Text>
          </View>
        </View>
        
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="battery-full" size={18} color="#64748b" />
            <Text style={styles.detailLabel}>Fuel Level:</Text>
            <Text style={[styles.detailValue, { color: busDetails?.fuelLevelPct < 30 ? '#dc2626' : '#166534' }]}>
              {busDetails?.fuelLevelPct || 0}%
            </Text>
          </View>
        </View>
      </View>

      {/* Health Score Card */}
      {predictiveData && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>📊 Bus Health Score</Text>
          <View style={styles.healthScoreContainer}>
            <View style={[styles.healthScoreCircle, { borderColor: getHealthColor(predictiveData.healthScore) }]}>
              <Text style={[styles.healthScoreText, { color: getHealthColor(predictiveData.healthScore) }]}>
                {predictiveData.healthScore}%
              </Text>
            </View>
            <View style={styles.healthDetails}>
              <Text style={styles.healthLabel}>Predicted Next Service:</Text>
              <Text style={styles.healthValue}>{predictiveData.predictedNextService}</Text>
            </View>
          </View>
          
          {predictiveData.riskFactors.length > 0 && (
            <View style={styles.riskFactorsContainer}>
              <Text style={styles.riskFactorsTitle}>⚠️ Risk Factors:</Text>
              {predictiveData.riskFactors.map((factor, index) => (
                <View key={index} style={styles.riskFactorItem}>
                  <Ionicons name="warning" size={16} color="#f59e0b" />
                  <Text style={styles.riskFactorText}>{factor}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Maintenance Alerts Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🔧 Maintenance Alerts ({maintenanceAlerts.length})</Text>
        
        {maintenanceAlerts.length === 0 ? (
          <View style={styles.noAlertsContainer}>
            <Ionicons name="checkmark-circle" size={48} color="#22c55e" />
            <Text style={styles.noAlertsText}>No active maintenance alerts</Text>
          </View>
        ) : (
          maintenanceAlerts.map((alert) => (
            <View key={alert._id} style={styles.alertItem}>
              <View style={[styles.alertPriorityBadge, { backgroundColor: getPriorityColor(alert.priority) }]}>
                <Text style={styles.alertPriorityText}>{alert.priority.toUpperCase()}</Text>
              </View>
              <View style={styles.alertContent}>
                <Text style={styles.alertIssue}>{alert.issue}</Text>
                <Text style={styles.alertDate}>Reported: {new Date(alert.reportedAt).toLocaleDateString()}</Text>
                {alert.predictedDueAt && (
                  <Text style={styles.alertDue}>Due: {new Date(alert.predictedDueAt).toLocaleDateString()}</Text>
                )}
              </View>
            </View>
          ))
        )}
      </View>

      {/* Service History */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>📅 Service Information</Text>
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="calendar" size={18} color="#64748b" />
            <Text style={styles.detailLabel}>Last Service:</Text>
            <Text style={styles.detailValue}>
              {busDetails?.lastServiceAt ? new Date(busDetails.lastServiceAt).toLocaleDateString() : 'N/A'}
            </Text>
          </View>
        </View>
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="calendar-outline" size={18} color="#64748b" />
            <Text style={styles.detailLabel}>Next Service Due:</Text>
            <Text style={styles.detailValue}>
              {busDetails?.nextServiceDueAt ? new Date(busDetails.nextServiceDueAt).toLocaleDateString() : 'N/A'}
            </Text>
          </View>
        </View>

        {serviceLogs.length > 0 && (
          <>
            <Text style={styles.cardTitle}>🔧 Recent Service Logs</Text>
            {serviceLogs.slice(0, 3).map((log) => (
              <View key={log._id} style={styles.serviceLogItem}>
                <View style={styles.serviceLogHeader}>
                  <Text style={styles.serviceLogType}>{log.serviceType.replace('_', ' ').toUpperCase()}</Text>
                  <Text style={styles.serviceLogDate}>{new Date(log.serviceDate).toLocaleDateString()}</Text>
                </View>
                {log.description && (
                  <Text style={styles.serviceLogDescription}>{log.description}</Text>
                )}
                <Text style={styles.serviceLogMileage}>Mileage: {log.mileageAtService.toLocaleString()} km</Text>
              </View>
            ))}
          </>
        )}
      </View>

      {/* Service Interval Predictions */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🔮 Service Interval Predictions</Text>
        {renderServiceInterval('Oil Change', busDetails?.serviceIntervals?.oilChange || 0, 5000, busDetails?.lastServiceDates?.oilChange)}
        {renderServiceInterval('Brake Service', busDetails?.serviceIntervals?.brakeService || 0, 20000, busDetails?.lastServiceDates?.brakeService)}
        {renderServiceInterval('Tire Change', busDetails?.serviceIntervals?.tireChange || 0, 40000, busDetails?.lastServiceDates?.tireChange)}
        {renderServiceInterval('Engine Service', busDetails?.serviceIntervals?.engineService || 0, 30000, busDetails?.lastServiceDates?.engineService)}
      </View>

      {/* Monthly Tracking */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>📊 Monthly Tracking</Text>
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="calendar" size={18} color="#64748b" />
            <Text style={styles.detailLabel}>Month:</Text>
            <Text style={styles.detailValue}>
              {busDetails?.monthlyMileage ? new Date(busDetails.monthlyMileage.year, busDetails.monthlyMileage.month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'N/A'}
            </Text>
          </View>
        </View>
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="speedometer" size={18} color="#64748b" />
            <Text style={styles.detailLabel}>Monthly Mileage:</Text>
            <Text style={styles.detailValue}>{busDetails?.monthlyMileage?.mileage?.toLocaleString() || 0} km</Text>
          </View>
        </View>
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="bus" size={18} color="#64748b" />
            <Text style={styles.detailLabel}>Trips Completed:</Text>
            <Text style={styles.detailValue}>{busDetails?.monthlyMileage?.tripsCompleted || 0}</Text>
          </View>
        </View>
      </View>

      <TouchableOpacity style={styles.refreshButton} onPress={fetchBPMData}>
        <Ionicons name="refresh" size={20} color="#2563eb" />
        <Text style={styles.refreshButtonText}>Refresh Data</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logServiceButton} onPress={() => setShowServiceModal(true)}>
        <Ionicons name="build" size={20} color="white" />
        <Text style={styles.logServiceButtonText}>Log Service</Text>
      </TouchableOpacity>
      </ScrollView>

      {/* Service Log Modal */}
      {showServiceModal && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Log Service</Text>
              <TouchableOpacity onPress={() => setShowServiceModal(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>Service Type</Text>
                <View style={styles.pickerContainer}>
                  <Text
                    style={styles.pickerText}
                    onPress={() => {
                      Alert.alert('Select Service Type', '', [
                        { text: 'Routine', onPress: () => setServiceForm({ ...serviceForm, serviceType: 'routine' }) },
                        { text: 'Oil Change', onPress: () => setServiceForm({ ...serviceForm, serviceType: 'oil_change' }) },
                        { text: 'Tire Change', onPress: () => setServiceForm({ ...serviceForm, serviceType: 'tire_change' }) },
                        { text: 'Brake Service', onPress: () => setServiceForm({ ...serviceForm, serviceType: 'brake_service' }) },
                        { text: 'Engine Repair', onPress: () => setServiceForm({ ...serviceForm, serviceType: 'engine_repair' }) },
                        { text: 'Other', onPress: () => setServiceForm({ ...serviceForm, serviceType: 'other' }) },
                        { text: 'Cancel', style: 'cancel' },
                      ]);
                    }}
                  >
                    {serviceForm.serviceType.replace('_', ' ').toUpperCase()}
                  </Text>
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Description</Text>
                <TextInput
                  style={styles.input}
                  value={serviceForm.description}
                  onChangeText={(text) => setServiceForm({ ...serviceForm, description: text })}
                  placeholder="Service description"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Mileage at Service (km)</Text>
                <TextInput
                  style={styles.input}
                  value={String(serviceForm.mileageAtService)}
                  onChangeText={(text) => setServiceForm({ ...serviceForm, mileageAtService: Number(text) })}
                  placeholder="Current mileage"
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Cost (optional)</Text>
                <TextInput
                  style={styles.input}
                  value={serviceForm.cost}
                  onChangeText={(text) => setServiceForm({ ...serviceForm, cost: text })}
                  placeholder="Service cost"
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Notes (optional)</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={serviceForm.notes}
                  onChangeText={(text) => setServiceForm({ ...serviceForm, notes: text })}
                  placeholder="Additional notes"
                  multiline
                  numberOfLines={3}
                />
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowServiceModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.submitButton]}
                onPress={submitServiceLog}
                disabled={submittingService}
              >
                {submittingService ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.submitButtonText}>Submit</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f1f5f9',
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    color: '#64748b',
    fontSize: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginTop: 16,
  },
  errorText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 8,
  },
  retryButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 24,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    backgroundColor: '#2563eb',
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerText: {
    marginLeft: 12,
  },
  headerTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    color: '#dbeafe',
    fontSize: 14,
    marginTop: 4,
  },
  card: {
    backgroundColor: 'white',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 12,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  detailRow: {
    marginBottom: 12,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 14,
    color: '#64748b',
    marginLeft: 8,
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    color: '#1e293b',
    fontWeight: '600',
  },
  healthScoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  healthScoreCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  healthScoreText: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  healthDetails: {
    flex: 1,
  },
  healthLabel: {
    fontSize: 14,
    color: '#64748b',
  },
  healthValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginTop: 4,
  },
  riskFactorsContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  riskFactorsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
  },
  riskFactorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  riskFactorText: {
    fontSize: 14,
    color: '#64748b',
    marginLeft: 8,
  },
  noAlertsContainer: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  noAlertsText: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 8,
  },
  alertItem: {
    flexDirection: 'row',
    marginBottom: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
  },
  alertPriorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginRight: 12,
  },
  alertPriorityText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  alertContent: {
    flex: 1,
  },
  alertIssue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  alertDate: {
    fontSize: 12,
    color: '#64748b',
  },
  alertDue: {
    fontSize: 12,
    color: '#dc2626',
    marginTop: 2,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
    margin: 16,
    paddingVertical: 12,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  refreshButtonText: {
    color: '#2563eb',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  logServiceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#22c55e',
    margin: 16,
    paddingVertical: 12,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  logServiceButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    width: '90%',
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  modalBody: {
    padding: 16,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 8,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#f8fafc',
  },
  pickerText: {
    fontSize: 16,
    color: '#1e293b',
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#f8fafc',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#e2e8f0',
  },
  cancelButtonText: {
    color: '#475569',
    fontSize: 16,
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: '#2563eb',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  serviceLogItem: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  serviceLogHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  serviceLogType: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#2563eb',
  },
  serviceLogDate: {
    fontSize: 12,
    color: '#64748b',
  },
  serviceLogDescription: {
    fontSize: 14,
    color: '#475569',
    marginBottom: 4,
  },
  serviceLogMileage: {
    fontSize: 12,
    color: '#64748b',
  },
  serviceIntervalItem: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  serviceIntervalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  serviceIntervalName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  serviceIntervalStatus: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#e2e8f0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  serviceIntervalDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  serviceIntervalKm: {
    fontSize: 12,
    color: '#64748b',
  },
  serviceIntervalLastDate: {
    fontSize: 12,
    color: '#94a3b8',
  },
});
