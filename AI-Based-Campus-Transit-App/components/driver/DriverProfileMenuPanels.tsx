import { ActivityIndicator, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type {
  DriverAccountSecurity,
  DriverNotification,
  SupportInfo,
} from '../../services/api/driverApi';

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

function formatRelativeTime(value?: string | null) {
  if (!value) return 'Not available';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  const diffMs = Date.now() - parsed.getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return parsed.toLocaleDateString();
}

function capitalize(value?: string | null) {
  if (!value) return 'Not available';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function InfoRow({ label, value }: { label: string; value?: string | number | boolean | null }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{formatValue(value)}</Text>
    </View>
  );
}

export function DriverNotificationsPanel({
  loading,
  notifications,
  unreadCount,
}: {
  loading: boolean;
  notifications: DriverNotification[];
  unreadCount: number;
}) {
  if (loading) {
    return (
      <View style={styles.panelLoading}>
        <ActivityIndicator size="small" color="#2563eb" />
        <Text style={styles.panelLoadingText}>Loading notifications...</Text>
      </View>
    );
  }

  return (
    <View style={styles.panel}>
      <Text style={styles.panelSummary}>
        {unreadCount > 0 ? `${unreadCount} unread alert${unreadCount === 1 ? '' : 's'}` : 'All caught up'}
      </Text>
      {notifications.length > 0 ? (
        notifications.map((item) => (
          <View key={item.id} style={[styles.notificationItem, !item.isRead && styles.notificationUnread]}>
            <View style={styles.notificationHeader}>
              <Text style={styles.notificationTitle}>{item.title}</Text>
              {!item.isRead ? <View style={styles.unreadDot} /> : null}
            </View>
            <Text style={styles.notificationMessage}>{item.message}</Text>
            <Text style={styles.notificationTime}>{formatRelativeTime(item.time)}</Text>
          </View>
        ))
      ) : (
        <Text style={styles.emptyText}>No notifications yet. Trip updates and maintenance alerts will appear here.</Text>
      )}
    </View>
  );
}

export function DriverPrivacyPanel({
  loading,
  security,
}: {
  loading: boolean;
  security: DriverAccountSecurity | null;
}) {
  if (loading) {
    return (
      <View style={styles.panelLoading}>
        <ActivityIndicator size="small" color="#2563eb" />
        <Text style={styles.panelLoadingText}>Loading account security...</Text>
      </View>
    );
  }

  if (!security) {
    return (
      <View style={styles.panel}>
        <Text style={styles.emptyText}>Unable to load account security details.</Text>
      </View>
    );
  }

  return (
    <View style={styles.panel}>
      <InfoRow label="Account Email" value={security.email} />
      <InfoRow label="Driver Code" value={security.code} />
      <InfoRow label="Phone" value={security.phone} />
      <InfoRow label="Account Status" value={capitalize(security.status)} />
      <InfoRow label="Password Set" value={security.hasPasswordSet} />
      <InfoRow label="Location Tracking" value={security.isTracking} />
      <InfoRow label="License Number" value={security.licenseNo} />
      <InfoRow label="License Expiry" value={formatDateTime(security.licenseExpiry)} />
      <InfoRow label="License Status" value={capitalize(security.licenseStatus)} />
      <InfoRow
        label="Assigned Bus"
        value={
          security.assignedBus?.code || security.assignedBus?.numberPlate
            ? [security.assignedBus.code, security.assignedBus.numberPlate].filter(Boolean).join(' · ')
            : null
        }
      />
      <InfoRow label="Member Since" value={formatDateTime(security.memberSince)} />
      <InfoRow label="Last Updated" value={formatDateTime(security.lastUpdated)} />
    </View>
  );
}

export function DriverSupportPanel({
  loading,
  support,
}: {
  loading: boolean;
  support: SupportInfo | null;
}) {
  if (loading) {
    return (
      <View style={styles.panelLoading}>
        <ActivityIndicator size="small" color="#2563eb" />
        <Text style={styles.panelLoadingText}>Loading support contacts...</Text>
      </View>
    );
  }

  const contacts = support?.contacts?.length
    ? support.contacts
    : support?.primary
      ? [support.primary]
      : [];

  if (contacts.length === 0) {
    return (
      <View style={styles.panel}>
        <Text style={styles.emptyText}>No support contacts are configured yet.</Text>
      </View>
    );
  }

  return (
    <View style={styles.panel}>
      {contacts.map((contact) => (
        <View key={contact.email} style={styles.supportContactCard}>
          <Text style={styles.supportName}>{contact.name}</Text>
          <Text style={styles.supportMeta}>{formatValue(contact.department)}</Text>
          <View style={styles.supportActions}>
            <TouchableOpacity
              style={[styles.supportActionButton, !contact.email && styles.supportActionDisabled]}
              disabled={!contact.email}
              onPress={() => contact.email && Linking.openURL(`mailto:${contact.email}`)}
            >
              <Ionicons name="mail-outline" size={16} color="#2563eb" />
              <Text style={styles.supportActionText}>{formatValue(contact.email)}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.supportActionButton, !contact.phone && styles.supportActionDisabled]}
              disabled={!contact.phone}
              onPress={() => contact.phone && Linking.openURL(`tel:${contact.phone}`)}
            >
              <Ionicons name="call-outline" size={16} color="#2563eb" />
              <Text style={styles.supportActionText}>{formatValue(contact.phone)}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    backgroundColor: '#f8fafc',
  },
  panelLoading: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  panelLoadingText: {
    marginTop: 8,
    color: '#64748b',
    fontSize: 13,
  },
  panelSummary: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 14,
    color: '#94a3b8',
    lineHeight: 20,
    textAlign: 'center',
    paddingVertical: 8,
  },
  notificationItem: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#e2e8f0',
  },
  notificationUnread: {
    borderColor: '#bfdbfe',
    backgroundColor: '#eff6ff',
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  notificationTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2563eb',
  },
  notificationMessage: {
    marginTop: 4,
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
  },
  notificationTime: {
    marginTop: 6,
    fontSize: 11,
    color: '#94a3b8',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0',
  },
  infoLabel: {
    flex: 1,
    color: '#64748b',
    fontSize: 13,
  },
  infoValue: {
    flex: 1,
    textAlign: 'right',
    color: '#0f172a',
    fontSize: 13,
    fontWeight: '600',
  },
  supportContactCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#e2e8f0',
  },
  supportName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  supportMeta: {
    marginTop: 4,
    fontSize: 13,
    color: '#64748b',
  },
  supportActions: {
    marginTop: 10,
    gap: 8,
  },
  supportActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  supportActionDisabled: {
    opacity: 0.5,
  },
  supportActionText: {
    flex: 1,
    color: '#2563eb',
    fontSize: 13,
    fontWeight: '600',
  },
});
