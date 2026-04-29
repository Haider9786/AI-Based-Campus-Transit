import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, Animated, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { height } = Dimensions.get('window');

interface ProfileModalProps {
  visible: boolean;
  onClose: () => void;
  userType?: 'student' | 'driver';
  userName?: string;
  userEmail?: string;
  onLogout?: () => void;
}

export default function ProfileModal({ 
  visible, 
  onClose, 
  userType = 'student', 
  userName, 
  userEmail,
  onLogout 
}: ProfileModalProps) {
  const [slideAnim] = React.useState(new Animated.Value(-height));

  useEffect(() => {
    if (visible) {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: -height,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, slideAnim]);

  const handleLogout = () => {
    onClose();
    if (onLogout) {
      onLogout();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View style={[styles.modalContainer, { transform: [{ translateY: slideAnim }] }]}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={styles.headerContent}>
              <Ionicons name="person-circle" size={64} color="#2563eb" />
              <View style={styles.headerText}>
                <Text style={styles.userName}>{userName || 'User'}</Text>
                <Text style={styles.userEmail}>{userEmail || 'user@example.com'}</Text>
                <View style={[styles.userTypeBadge, { backgroundColor: userType === 'driver' ? '#dbeafe' : '#dcfce7' }]}>
                  <Text style={[styles.userTypeText, { color: userType === 'driver' ? '#1e40af' : '#166534' }]}>
                    {userType === 'driver' ? 'Driver' : 'Student'}
                  </Text>
                </View>
              </View>
            </View>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Ionicons name="close" size={28} color="#64748b" />
            </TouchableOpacity>
          </View>

          {/* Content */}
          <ScrollView style={styles.modalContent}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Account Information</Text>
              
              <View style={styles.infoRow}>
                <Ionicons name="person" size={20} color="#64748b" />
                <Text style={styles.infoLabel}>Name</Text>
                <Text style={styles.infoValue}>{userName || 'N/A'}</Text>
              </View>
              
              <View style={styles.infoRow}>
                <Ionicons name="mail" size={20} color="#64748b" />
                <Text style={styles.infoLabel}>Email</Text>
                <Text style={styles.infoValue}>{userEmail || 'N/A'}</Text>
              </View>
              
              <View style={styles.infoRow}>
                <Ionicons name="shield-checkmark" size={20} color="#64748b" />
                <Text style={styles.infoLabel}>Account Type</Text>
                <Text style={styles.infoValue}>{userType === 'driver' ? 'Driver' : 'Student'}</Text>
              </View>
            </View>


            <View style={styles.section}>
              <Text style={styles.sectionTitle}>App Info</Text>
              
              <View style={styles.infoRow}>
                <Ionicons name="information-circle" size={20} color="#64748b" />
                <Text style={styles.infoLabel}>Version</Text>
                <Text style={styles.infoValue}>1.0.0</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={20} color="#dc2626" />
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
  },
  modalContainer: {
    backgroundColor: 'white',
    height: height * 0.85,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerText: {
    marginLeft: 16,
    flex: 1,
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  userEmail: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  userTypeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  userTypeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  closeButton: {
    padding: 8,
    marginLeft: 8,
  },
  modalContent: {
    flex: 1,
  },
  section: {
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  infoLabel: {
    flex: 1,
    fontSize: 14,
    color: '#64748b',
    marginLeft: 12,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  actionText: {
    flex: 1,
    fontSize: 14,
    color: '#1e293b',
    marginLeft: 12,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    margin: 24,
    paddingVertical: 16,
    backgroundColor: '#fee2e2',
    borderRadius: 12,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#dc2626',
    marginLeft: 8,
  },
});
