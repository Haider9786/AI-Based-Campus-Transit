import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const PaymentVerification = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState({});

  useEffect(() => {
    fetchPendingPayments();
  }, []);

  const fetchPendingPayments = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://192.168.100.139:5000/api/payment-verification/pending');
      const data = await response.json();
      
      if (data.success) {
        setPayments(data.payments);
      } else {
        Alert.alert('Error', 'Failed to fetch pending payments');
      }
    } catch (error) {
      console.error('Fetch payments error:', error);
      Alert.alert('Error', 'Network error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (paymentId, verified) => {
    Alert.alert(
      'Verify Payment',
      `Are you sure you want to ${verified ? 'verify' : 'reject'} this payment?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: verified ? 'Verify' : 'Reject',
          style: verified ? 'default' : 'destructive',
          onPress: async () => {
            try {
              setVerifying(prev => ({ ...prev, [paymentId]: true }));
              
              const response = await fetch(`http://192.168.100.139:5000/api/payment-verification/verify/${paymentId}`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  verified,
                  notes: verified ? 'Payment verified successfully' : 'Payment rejected - invalid receipt'
                })
              });

              const result = await response.json();
              
              if (result.success) {
                Alert.alert(
                  'Success',
                  `Payment ${verified ? 'verified' : 'rejected'} successfully!`,
                  [
                    {
                      text: 'OK',
                      onPress: () => fetchPendingPayments()
                    }
                  ]
                );
              } else {
                Alert.alert('Error', 'Failed to verify payment');
              }
            } catch (error) {
              console.error('Verification error:', error);
              Alert.alert('Error', 'Network error occurred');
            } finally {
              setVerifying(prev => ({ ...prev, [paymentId]: false }));
            }
          },
        },
      ]
    );
  };

  const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR'
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1D4ED8" />
        <Text style={styles.loadingText}>Loading pending payments...</Text>
      </View>
    );
  }

  if (payments.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="checkmark-circle" size={48} color="#22c55e" />
        <Text style={styles.emptyText}>No pending payments</Text>
        <Text style={styles.emptySubtext}>All payments have been processed</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Payment Verification</Text>
        <Text style={styles.headerSubtitle}>Review and verify student payments</Text>
      </View>

      {payments.map((payment) => (
        <View key={payment._id} style={styles.paymentCard}>
          <View style={styles.paymentHeader}>
            <View style={styles.studentInfo}>
              <Text style={styles.studentName}>{payment.studentId?.name}</Text>
              <Text style={styles.studentDetails}>
                {payment.studentId?.rollNo} • {payment.studentId?.email}
              </Text>
            </View>
            <View style={styles.paymentAmount}>
              <Text style={styles.amount}>{formatAmount(payment.amount)}</Text>
              <View style={[
                styles.statusBadge,
                payment.method === 'easypaisa' ? styles.easypaisaBadge : styles.jazzcashBadge
              ]}>
                <Text style={styles.methodText}>
                  {payment.method === 'easypaisa' ? 'Easypaisa' : 'JazzCash'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.paymentDetails}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Transaction ID:</Text>
              <Text style={styles.detailValue}>{payment.transactionId}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Payment Method:</Text>
              <Text style={styles.detailValue}>
                {payment.method === 'easypaisa' ? 'Easypaisa' : 'JazzCash'}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Submitted:</Text>
              <Text style={styles.detailValue}>{formatDate(payment.submittedAt)}</Text>
            </View>
          </View>

          {/* Receipt Image */}
          {payment.receiptImage && (
            <View style={styles.receiptSection}>
              <Text style={styles.receiptTitle}>Payment Receipt</Text>
              <Image 
                source={{ uri: `data:image/jpeg;base64,${payment.receiptImage}` }} 
                style={styles.receiptImage}
                resizeMode="contain"
              />
            </View>
          )}

          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.verifyButton, styles.rejectButton]}
              onPress={() => handleVerify(payment._id, false)}
              disabled={verifying[payment._id]}
            >
              {verifying[payment._id] ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Reject</Text>
              )}
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.verifyButton, styles.approveButton]}
              onPress={() => handleVerify(payment._id, true)}
              disabled={verifying[payment._id]}
            >
              {verifying[payment._id] ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Verify</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc'
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc'
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748b'
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    paddingVertical: 60
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#22c55e',
    marginTop: 16
  },
  emptySubtext: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 8
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb'
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#64748b'
  },
  paymentCard: {
    backgroundColor: '#fff',
    margin: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16
  },
  studentInfo: {
    flex: 1
  },
  studentName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4
  },
  studentDetails: {
    fontSize: 14,
    color: '#64748b'
  },
  paymentAmount: {
    alignItems: 'flex-end'
  },
  amount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#059669',
    marginBottom: 4
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  easypaisaBadge: {
    backgroundColor: '#00A651'
  },
  jazzcashBadge: {
    backgroundColor: '#FF6600'
  },
  methodText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold'
  },
  paymentDetails: {
    marginBottom: 16
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8
  },
  detailLabel: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500'
  },
  detailValue: {
    fontSize: 14,
    color: '#1f2937',
    fontWeight: '500'
  },
  receiptSection: {
    marginBottom: 16
  },
  receiptTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8
  },
  receiptImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    backgroundColor: '#f3f4f6'
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12
  },
  verifyButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center'
  },
  rejectButton: {
    backgroundColor: '#ef4444'
  },
  approveButton: {
    backgroundColor: '#22c55e'
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16
  }
});

export default PaymentVerification;
