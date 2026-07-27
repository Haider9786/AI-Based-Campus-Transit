import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { driverApi, type SupportContact } from '../../services/api/driverApi';

function formatValue(value?: string | null) {
  if (!value) return 'Not available';
  return value;
}

function ContactCard({ contact }: { contact: SupportContact }) {
  const openEmail = () => {
    if (contact.email) {
      Linking.openURL(`mailto:${contact.email}`);
    }
  };

  const openPhone = () => {
    if (contact.phone) {
      Linking.openURL(`tel:${contact.phone}`);
    }
  };

  return (
    <View style={styles.contactCard}>
      <Text style={styles.contactName}>{contact.name}</Text>
      <Text style={styles.contactMeta}>{formatValue(contact.department)}</Text>
      <View style={styles.contactRow}>
        <Text style={styles.contactLabel}>Email</Text>
        <TouchableOpacity onPress={openEmail} disabled={!contact.email}>
          <Text style={[styles.contactValue, contact.email && styles.linkText]}>
            {formatValue(contact.email)}
          </Text>
        </TouchableOpacity>
      </View>
      <View style={styles.contactRow}>
        <Text style={styles.contactLabel}>Phone</Text>
        <TouchableOpacity onPress={openPhone} disabled={!contact.phone}>
          <Text style={[styles.contactValue, contact.phone && styles.linkText]}>
            {formatValue(contact.phone)}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function ContactAdminScreen() {
  const [loading, setLoading] = useState(true);
  const [contacts, setContacts] = useState<SupportContact[]>([]);
  const [primary, setPrimary] = useState<SupportContact | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadSupport = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await driverApi.getSupport();
        if (!active) return;

        if (response.success) {
          setPrimary(response.support.primary);
          setContacts(response.support.contacts || []);
        }
      } catch {
        if (active) {
          setError('Unable to load support contacts');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadSupport();

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Loading support contacts...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <View style={styles.iconWrap}>
          <Ionicons name="help-circle-outline" size={28} color="#2563eb" />
        </View>
        <Text style={styles.title}>Support</Text>
        <Text style={styles.subtitle}>
          Contact the transport office for assignment, route, or account issues.
        </Text>

        {error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : primary || contacts.length > 0 ? (
          <>
            {primary ? (
              <>
                <Text style={styles.sectionHeading}>Primary Contact</Text>
                <ContactCard contact={primary} />
              </>
            ) : null}

            {contacts.filter((contact) => contact.email !== primary?.email).length > 0 ? (
              <>
                <Text style={styles.sectionHeading}>Other Contacts</Text>
                {contacts
                  .filter((contact) => contact.email !== primary?.email)
                  .map((contact) => (
                    <ContactCard key={contact.email} contact={contact} />
                  ))}
              </>
            ) : null}
          </>
        ) : (
          <View style={styles.contactBox}>
            <Text style={styles.contactLabel}>Support status</Text>
            <Text style={styles.contactValue}>Not available</Text>
          </View>
        )}

        <TouchableOpacity style={styles.secondaryButton} onPress={() => router.back()}>
          <Text style={styles.secondaryButtonText}>Back</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    color: '#64748b',
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
  },
  subtitle: {
    marginTop: 8,
    color: '#64748b',
    lineHeight: 20,
  },
  sectionHeading: {
    marginTop: 18,
    marginBottom: 8,
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  contactBox: {
    marginTop: 18,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
  },
  contactCard: {
    marginTop: 8,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#e2e8f0',
  },
  contactName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  contactMeta: {
    marginTop: 4,
    color: '#64748b',
    fontSize: 13,
  },
  contactRow: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  contactLabel: {
    fontSize: 13,
    color: '#64748b',
  },
  contactValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
  },
  linkText: {
    color: '#2563eb',
  },
  errorText: {
    marginTop: 16,
    color: '#ef4444',
    lineHeight: 20,
  },
  secondaryButton: {
    marginTop: 18,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: '#e2e8f0',
  },
  secondaryButtonText: {
    color: '#0f172a',
    fontSize: 15,
    fontWeight: '600',
  },
});
