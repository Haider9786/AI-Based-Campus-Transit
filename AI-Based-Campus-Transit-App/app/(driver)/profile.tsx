import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../../services/context/AuthContext';
import { driverApi, type Assignment, type DriverProfile, type DriverNotification, type DriverAccountSecurity } from '../../services/api/driverApi';
import {
  DriverNotificationsPanel,
  DriverPrivacyPanel,
  DriverSupportPanel,
} from '../../components/driver/DriverProfileMenuPanels';

type DriverStats = Awaited<ReturnType<typeof driverApi.getStats>>['stats'];
type DriverSchedule = Awaited<ReturnType<typeof driverApi.getSchedule>>['schedule'];
type DriverDocuments = Awaited<ReturnType<typeof driverApi.getDocuments>>['documents'];

function formatDate(value?: string | null) {
  if (!value) return 'Not available';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString();
}

function formatValue(value?: string | number | boolean | null) {
  if (value === null || value === undefined || value === '') return 'Not available';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

function formatDateTime(value?: string | null) {
  if (!value) return 'Not available';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString();
}

function SectionCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      <View style={{ marginTop: 12 }}>{children}</View>
    </View>
  );
}

function DataRow({ label, value }: { label: string; value?: string | number | boolean | null }) {
  return (
    <View style={styles.dataRow}>
      <Text style={styles.dataLabel}>{label}</Text>
      <Text style={styles.dataValue}>{formatValue(value)}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const [profile, setProfile] = useState<DriverProfile | null>(null);
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [stats, setStats] = useState<DriverStats | null>(null);
  const [schedule, setSchedule] = useState<DriverSchedule | null>(null);
  const [documents, setDocuments] = useState<DriverDocuments>([]);
  const [supportInfo, setSupportInfo] = useState<Awaited<ReturnType<typeof driverApi.getSupport>>['support'] | null>(null);
  const [driverNotifications, setDriverNotifications] = useState<DriverNotification[]>([]);
  const [notificationUnreadCount, setNotificationUnreadCount] = useState(0);
  const [accountSecurity, setAccountSecurity] = useState<DriverAccountSecurity | null>(null);
  const [openProfileSection, setOpenProfileSection] = useState<'notifications' | 'privacy' | 'support' | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [profileResponse, assignmentResponse, statsResponse, scheduleResponse, documentsResponse, supportResponse, notificationsResponse, securityResponse] = await Promise.all([
          driverApi.getProfile(),
          driverApi.getAssignment().catch(() => null),
          driverApi.getStats().catch(() => null),
          driverApi.getSchedule().catch(() => null),
          driverApi.getDocuments().catch(() => null),
          driverApi.getSupport().catch(() => null),
          driverApi.getNotifications().catch(() => null),
          driverApi.getAccountSecurity().catch(() => null),
        ]);

        if (!active) return;

        if (profileResponse?.success) {
          setProfile(profileResponse.driver);
        }

        if (assignmentResponse?.success) {
          setAssignment(assignmentResponse.assignment);
        }

        if (statsResponse?.success) {
          setStats(statsResponse.stats);
        }

        if (scheduleResponse?.success) {
          setSchedule(scheduleResponse.schedule);
        }

        if (documentsResponse?.success) {
          setDocuments(documentsResponse.documents);
        }

        if (supportResponse?.success) {
          setSupportInfo(supportResponse.support);
        }

        if (notificationsResponse?.success) {
          setDriverNotifications(notificationsResponse.notifications);
          setNotificationUnreadCount(notificationsResponse.unreadCount);
        }

        if (securityResponse?.success) {
          setAccountSecurity(securityResponse.security);
        }
      } catch (err) {
        if (active) {
          setError('Unable to load driver profile data');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      active = false;
    };
  }, []);

  const displayName = profile?.name || user?.name || 'Not available';
  const initials = useMemo(() => {
    const source = displayName.trim();
    if (!source || source === 'Not available') return 'D';
    return source
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }, [displayName]);

  const toggleProfileSection = (section: 'notifications' | 'privacy' | 'support') => {
    setOpenProfileSection((current) => (current === section ? null : section));
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/');
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Loading profile data...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.loadingContainer}>
        <Ionicons name="alert-circle-outline" size={36} color="#ef4444" />
        <Text style={styles.loadingText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => router.replace('/(driver)/profile')}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const bus = profile?.assignedBusId || assignment?.busId || null;
  const route = assignment?.routeId || schedule?.route || null;
  const todayStatus = schedule?.today.trip?.status || (schedule?.today.hasTrip ? 'Available' : 'Not available');

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.heroCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={styles.heroText}>
          <Text style={styles.title}>{displayName}</Text>
          <Text style={styles.subtitle}>{formatValue(profile?.code || user?.code)}</Text>
        </View>
      </View>

      <SectionCard title="Profile Details" subtitle="Live driver account information">
        <DataRow label="Driver Code" value={profile?.code || user?.code} />
        <DataRow label="Email" value={profile?.email || user?.email} />
        <DataRow label="Phone" value={profile?.phone || user?.phone} />
        <DataRow label="License Number" value={profile?.licenseNo || stats?.licenseNo || user?.licenseNo} />
        <DataRow label="License Expiry" value={profile?.licenseExpiry || stats?.licenseExpiry} />
        <DataRow label="Hire Date" value={profile?.hireDate || stats?.hireDate} />
        <DataRow label="Status" value={profile?.status || user?.status} />
        <DataRow label="Shift" value={profile?.shift} />
      </SectionCard>

      <SectionCard title="Assignment" subtitle="Current bus and route assignment">
        <DataRow label="Bus Code" value={bus?.code} />
        <DataRow label="Number Plate" value={bus?.numberPlate} />
        <DataRow label="Bus Model" value={bus?.model} />
        <DataRow label="Bus Capacity" value={bus?.capacity} />
        <DataRow label="Route Code" value={route?.code} />
        <DataRow label="Route Name" value={route?.name} />
        <DataRow label="Assignment Date" value={assignment?.effectiveFrom} />
        <DataRow label="Primary Assignment" value={assignment?.isPrimary} />
        <DataRow label="Today Trip Status" value={todayStatus} />
      </SectionCard>

      <SectionCard title="Performance" subtitle="Live driver statistics">
        <DataRow label="Total Trips" value={stats?.totalTrips} />
        <DataRow label="Completed Trips" value={stats?.completedTrips} />
        <DataRow label="Trips This Month" value={stats?.tripsThisMonth} />
        <DataRow label="Students Served" value={stats?.totalStudentsServed} />
        <DataRow label="On-Time %" value={stats?.onTimePercentage !== undefined ? `${stats.onTimePercentage}%` : null} />
        <DataRow label="Rating" value={stats?.rating != null ? stats.rating : null} />
        <DataRow label="Experience Years" value={stats?.experienceYears} />
      </SectionCard>

      <SectionCard title="Schedule" subtitle="Weekly and today's schedule information">
        <DataRow label="Route" value={schedule?.route?.name || schedule?.route?.code} />
        <DataRow label="Today Trip" value={schedule?.today.hasTrip} />
        <DataRow label="Scheduled Start" value={schedule?.today.trip?.scheduledStartTime ? formatDateTime(schedule.today.trip.scheduledStartTime) : null} />
        <DataRow label="Scheduled End" value={schedule?.today.trip?.scheduledEndTime ? formatDateTime(schedule.today.trip.scheduledEndTime) : null} />
        {(schedule?.weeklySchedule || []).slice(0, 3).map((item) => (
          <View key={item.day} style={styles.scheduleItem}>
            <Text style={styles.scheduleDay}>{item.day}</Text>
            <Text style={styles.scheduleValue}>{formatValue(item.status)}</Text>
          </View>
        ))}
      </SectionCard>

      <SectionCard title="Documents" subtitle="Verification status from the live record">
        {documents.length > 0 ? (
          documents.map((document) => (
            <View key={`${document.type}-${document.number}`} style={styles.documentItem}>
              <Text style={styles.documentName}>{document.type}</Text>
              <Text style={styles.documentMeta}>{document.number || 'Not available'}</Text>
              <Text style={styles.documentMeta}>Expiry: {formatDate(document.expiryDate)}</Text>
              <Text style={styles.documentMeta}>Status: {formatValue(document.status)}</Text>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>No document records available.</Text>
        )}
      </SectionCard>

      <SectionCard title="Account Actions" subtitle="Notifications, security, and support">
        <TouchableOpacity style={styles.menuItem} onPress={() => toggleProfileSection('notifications')}>
          <Ionicons name="notifications-outline" size={20} color="#64748b" />
          <Text style={styles.menuText}>Notifications</Text>
          {notificationUnreadCount > 0 ? (
            <View style={styles.menuBadge}>
              <Text style={styles.menuBadgeText}>{notificationUnreadCount}</Text>
            </View>
          ) : null}
          <Ionicons name={openProfileSection === 'notifications' ? 'chevron-down' : 'chevron-forward'} size={18} color="#94a3b8" />
        </TouchableOpacity>
        {openProfileSection === 'notifications' ? (
          <DriverNotificationsPanel
            loading={false}
            notifications={driverNotifications}
            unreadCount={notificationUnreadCount}
          />
        ) : null}

        <TouchableOpacity style={styles.menuItem} onPress={() => toggleProfileSection('privacy')}>
          <Ionicons name="shield-outline" size={20} color="#64748b" />
          <Text style={styles.menuText}>Privacy & Security</Text>
          <Ionicons name={openProfileSection === 'privacy' ? 'chevron-down' : 'chevron-forward'} size={18} color="#94a3b8" />
        </TouchableOpacity>
        {openProfileSection === 'privacy' ? (
          <DriverPrivacyPanel loading={false} security={accountSecurity} />
        ) : null}

        <TouchableOpacity style={styles.menuItem} onPress={() => toggleProfileSection('support')}>
          <Ionicons name="help-circle-outline" size={20} color="#64748b" />
          <Text style={styles.menuText}>Help & Support</Text>
          <Ionicons name={openProfileSection === 'support' ? 'chevron-down' : 'chevron-forward'} size={18} color="#94a3b8" />
        </TouchableOpacity>
        {openProfileSection === 'support' ? (
          <DriverSupportPanel loading={false} support={supportInfo} />
        ) : null}

        <TouchableOpacity style={styles.secondaryButton} onPress={handleLogout}>
          <Text style={styles.secondaryButtonText}>Log Out</Text>
        </TouchableOpacity>
      </SectionCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    padding: 16,
    paddingBottom: 28,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#f8fafc',
  },
  loadingText: {
    marginTop: 12,
    color: '#64748b',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#2563eb',
  },
  retryButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  heroCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
    marginBottom: 16,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#1d4ed8',
    fontSize: 18,
    fontWeight: '700',
  },
  heroText: {
    marginLeft: 14,
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0f172a',
  },
  subtitle: {
    marginTop: 4,
    color: '#64748b',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  sectionSubtitle: {
    marginTop: 4,
    color: '#64748b',
    lineHeight: 20,
  },
  dataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0',
  },
  dataLabel: {
    flex: 1,
    color: '#475569',
    fontWeight: '500',
  },
  dataValue: {
    flex: 1,
    textAlign: 'right',
    color: '#0f172a',
    fontWeight: '600',
  },
  scheduleItem: {
    marginTop: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  scheduleDay: {
    fontWeight: '600',
    color: '#0f172a',
  },
  scheduleValue: {
    color: '#475569',
  },
  documentItem: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    marginBottom: 10,
  },
  documentName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  documentMeta: {
    marginTop: 4,
    color: '#475569',
  },
  emptyText: {
    color: '#64748b',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0',
  },
  menuText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 15,
    color: '#475569',
    fontWeight: '500',
  },
  menuBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    marginRight: 8,
  },
  menuBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  supportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    borderRadius: 12,
  },
  supportButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  secondaryButton: {
    marginTop: 10,
    backgroundColor: '#e2e8f0',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#0f172a',
    fontWeight: '600',
  },
});
