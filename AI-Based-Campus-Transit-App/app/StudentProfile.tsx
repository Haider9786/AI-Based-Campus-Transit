import { ScrollView, StyleSheet, Text, TouchableOpacity, View, Alert } from 'react-native';
import { Avatar } from 'react-native-paper';
import Svg, { Path } from 'react-native-svg';
import { useRouter } from 'expo-router';
import type { User } from '../services/api/authApi';
import { useAuth } from '../services/context/AuthContext';
import { useState, useEffect } from 'react';
import { socketService } from '../services/api/socket';
import QRCode from 'react-native-qrcode-svg';

// Type assertions to bypass React Native JSX issues
const RNView = View as any;
const RNText = Text as any;
const RNScrollView = ScrollView as any;
const RNTouchableOpacity = TouchableOpacity as any;

interface StudentProfileProps {
  user: User | null;
}

export function StudentProfile({ user }: StudentProfileProps) {
  const router = useRouter();
  const { logout } = useAuth();
  const [isPaymentVerified, setIsPaymentVerified] = useState(false);
  const [qrCode, setQrCode] = useState('');

  // Check payment verification status
  useEffect(() => {
    if (user?.paymentVerified) {
      setIsPaymentVerified(true);
      // Generate QR code with student ID
      generateQRCode();
    }

    // Listen for payment verification updates
    socketService.onPaymentVerified((data: any) => {
      if (data.verified) {
        setIsPaymentVerified(true);
        generateQRCode();
      }
    });

    return () => {
      socketService.off('payment:verified');
    };
  }, [user]);

  const generateQRCode = () => {
    // Simple QR code generation (in real app, use QR code library)
    const studentData = {
      id: user?.id || user?.rollNo || '',
      name: user?.name || '',
      email: user?.email || '',
      verified: true
    };
    setQrCode(JSON.stringify(studentData));
  };

  // Handle loading state when user is null
  if (!user) {
    return (
      <RNView style={[styles.container, { justifyContent: 'center', alignItems: 'center', padding: 40 }]}>
        <RNText style={{ color: '#64748b', fontSize: 16 }}>Loading profile...</RNText>
      </RNView>
    );
  }

  const initials = user.name
    ?.split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase() || 'U';

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
              router.replace('/');
            } catch (error) {
              Alert.alert('Error', 'Failed to logout');
            }
          },
        },
      ]
    );
  };

  
  return (
    <RNScrollView contentContainerStyle={styles.container}>
      {/* User Info */}
      <RNView style={styles.card}>
        <RNView style={styles.userInfo}>
          <Avatar.Text size={64} label={initials} />
          <RNView style={styles.userDetails}>
            <RNText style={styles.name}>{user.name || 'Unknown User'}</RNText>
            <RNText style={styles.subtitle}>Student ID: {user.rollNo || user.id || 'N/A'}</RNText>
            <RNView style={styles.badge}>
              <RNText style={styles.badgeText}>Student</RNText>
            </RNView>
          </RNView>
        </RNView>
        <RNTouchableOpacity style={styles.button}>
          <RNText style={styles.buttonText}>Edit Profile</RNText>
        </RNTouchableOpacity>
      </RNView>

      {/* Statistics */}
      <RNView style={styles.statsContainer}>
        <RNView style={styles.statCard}>
          <Svg width={24} height={24} viewBox="0 0 24 24" stroke="blue" fill="none">
            <Path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
            />
            <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </Svg>
          <RNText>124</RNText>
          <RNText style={styles.statLabel}>Trips</RNText>
        </RNView>

        <RNView style={styles.statCard}>
          <Svg width={24} height={24} viewBox="0 0 24 24" stroke="green" fill="none">
            <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </Svg>
          <RNText>42h</RNText>
          <RNText style={styles.statLabel}>Saved</RNText>
        </RNView>

        <RNView style={styles.statCard}>
          <Svg width={24} height={24} viewBox="0 0 24 24" stroke="gold" fill="none">
            <Path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
            />
          </Svg>
          <RNText>3</RNText>
          <RNText style={styles.statLabel}>Routes</RNText>
        </RNView>
      </RNView>

      {/* QR Code - Show after payment verification */}
      {isPaymentVerified && qrCode && (
        <RNView style={styles.card}>
          <RNText style={styles.sectionTitle}>Student QR Code</RNText>
          <RNText style={styles.sectionSubtitle}>Show this QR code to bus drivers</RNText>
          <RNView style={styles.qrCodeContainer}>
            <QRCode
              value={qrCode}
              size={200}
              color="black"
              backgroundColor="white"
            />
          </RNView>
          <RNView style={{ marginTop: 12, alignItems: 'center' }}>
            <RNText style={styles.qrInfoText}>Student ID: {user?.id || user?.rollNo}</RNText>
            <RNText style={styles.qrInfoText}>Name: {user?.name}</RNText>
          </RNView>
        </RNView>
      )}

      
      {/* Favorite Stops */}
      <RNView style={styles.card}>
        <RNText style={styles.sectionTitle}>Favorite Stops</RNText>
        {['Dhudihal', 'Balkassar'].map((stop, i) => (
          <RNView key={i} style={styles.stopCard}>
            <RNText>{stop}</RNText>
          </RNView>
        ))}
      </RNView>

      {/* Settings */}
      <RNView style={styles.card}>
        <RNTouchableOpacity style={styles.menuItem}>
          <RNText style={styles.menuText}>Settings</RNText>
        </RNTouchableOpacity>
        <RNTouchableOpacity style={styles.menuItem}>
          <RNText style={styles.menuText}>Account</RNText>
        </RNTouchableOpacity>
        <RNTouchableOpacity onPress={handleLogout} style={styles.menuItem}>
          <RNText style={[styles.menuText, { color: 'red' }]}>Logout</RNText>
        </RNTouchableOpacity>
      </RNView>

      {/* App Info */}
      <RNView style={styles.footer}>
        <RNText style={styles.footerText}>AI-based Campus Transit v1.0.0</RNText>
        <RNText style={styles.footerText}>Powered by AI & Real-time Data</RNText>
      </RNView>
    </RNScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  card: { backgroundColor: 'white', padding: 16, borderRadius: 12, marginBottom: 16 },
  userInfo: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  userDetails: { marginLeft: 12, flex: 1 },
  name: { fontSize: 18, fontWeight: 'bold' },
  subtitle: { fontSize: 14, color: '#718096' },
  badge: { marginTop: 4, backgroundColor: '#E2E8F0', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  badgeText: { fontSize: 12 },
  button: { marginTop: 12, paddingVertical: 8, backgroundColor: 'transparent', borderWidth: 1, borderColor: '#718096', borderRadius: 6, alignItems: 'center' },
  buttonText: { fontSize: 14 },
  statsContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  statCard: { flex: 1, backgroundColor: '#F8FAFC', padding: 12, alignItems: 'center', marginHorizontal: 4, borderRadius: 8 },
  statLabel: { fontSize: 12, color: '#718096' },
  sectionTitle: { fontSize: 14, marginBottom: 8, fontWeight: '600' },
  sectionSubtitle: { fontSize: 12, color: '#64748b', marginBottom: 12 },
  stopCard: { padding: 8, backgroundColor: '#F1F5F9', borderRadius: 8, marginBottom: 8 },
  menuItem: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  menuText: { fontSize: 16 },
    qrCodeContainer: {
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16
  },
  qrInfoText: { fontSize: 14, color: '#374151', marginTop: 4 },
  footer: { alignItems: 'center', marginBottom: 24 },
  footerText: { fontSize: 10, color: '#94A3B8', marginTop: 2 },
});
