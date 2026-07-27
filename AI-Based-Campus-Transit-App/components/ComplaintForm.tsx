import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../services/context/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SERVER_BASE_URL } from '../services/api/networkConfig';

interface ComplaintFormProps {
  onClose?: () => void;
}

export default function ComplaintForm({ onClose }: ComplaintFormProps) {
  const { user } = useAuth();
  const [category, setCategory] = useState<string>('');
  const [driverName, setDriverName] = useState<string>('');
  const [busNumber, setBusNumber] = useState<string>('');
  const [route, setRoute] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const handleDriverNameChange = (value: string) => {
    // Only allow letters and spaces
    setDriverName(value.replace(/[^a-zA-Z\s]/g, ''));
  };

  const handleSubmit = async () => {
    if (!category || !description) {
      Alert.alert('Missing Information', 'Please select a category and provide a description.');
      return;
    }

    try {
      setLoading(true);

      const token = await AsyncStorage.getItem('token');

      console.log('[ComplaintForm] Token exists:', !!token);
      console.log('[ComplaintForm] Token length:', token?.length);
      console.log('[ComplaintForm] Server URL:', SERVER_BASE_URL);

      if (!token) {
        Alert.alert('Authentication Error', 'Please login again');
        setLoading(false);
        return;
      }

      const response = await fetch(`${SERVER_BASE_URL}/api/complaints`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          category,
          driverName,
          busNumber,
          route,
          description,
        }),
      });

      const data = await response.json();

      console.log('Complaint response:', data);

      if (response.ok) {
        Alert.alert(
          'Complaint Sent',
          'Complaint sent to admin and will be resolved soon',
          [
            {
              text: 'OK',
              onPress: () => {
                // Reset form
                setCategory('');
                setDriverName('');
                setBusNumber('');
                setRoute('');
                setDescription('');
                if (onClose) onClose();
              },
            },
          ]
        );
      } else {
        Alert.alert('Error', data.message || data.error || 'Failed to submit complaint');
      }
    } catch (error) {
      console.error('Complaint submission error:', error);
      Alert.alert('Error', 'Failed to submit complaint. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    'Driver Behavior',
    'Bus Service',
    'Route Issue',
    'Punctuality',
    'Cleanliness',
    'Safety Concern',
    'Other',
  ];

  return (
    <ScrollView style={styles.container}>
      <View style={styles.form}>
        <View style={styles.section}>
          <Text style={styles.label}>Category *</Text>
          <View style={styles.categoryContainer}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.categoryButton,
                  category === cat && styles.categoryButtonActive,
                ]}
                onPress={() => setCategory(cat)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    category === cat && styles.categoryTextActive,
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Driver Name (Optional)</Text>
          <View style={styles.inputContainer}>
            <Ionicons name="person" size={20} color="#64748b" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Enter driver name"
              value={driverName}
              onChangeText={handleDriverNameChange}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Bus Number (Optional)</Text>
          <View style={styles.inputContainer}>
            <Ionicons name="bus" size={20} color="#64748b" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Enter bus number"
              value={busNumber}
              onChangeText={setBusNumber}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Route (Optional)</Text>
          <View style={styles.inputContainer}>
            <Ionicons name="map" size={20} color="#64748b" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Enter route name"
              value={route}
              onChangeText={setRoute}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Description *</Text>
          <View style={styles.textAreaContainer}>
            <TextInput
              style={styles.textArea}
              placeholder="Describe your complaint in detail..."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={5}
              textAlignVertical="top"
            />
          </View>
        </View>

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <Ionicons name="send" size={20} color="white" />
              <Text style={styles.submitButtonText}>Submit Complaint</Text>
            </>
          )}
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
  header: {
    padding: 24,
    backgroundColor: '#2563eb',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  subtitle: {
    fontSize: 14,
    color: '#dbeafe',
    marginTop: 4,
  },
  form: {
    padding: 16,
  },
  section: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryButton: {
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  categoryButtonActive: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  categoryText: {
    fontSize: 14,
    color: '#64748b',
  },
  categoryTextActive: {
    color: 'white',
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 14,
    color: '#1e293b',
  },
  textAreaContainer: {
    backgroundColor: 'white',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  textArea: {
    fontSize: 14,
    color: '#1e293b',
    minHeight: 100,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563eb',
    paddingVertical: 16,
    borderRadius: 8,
    marginTop: 8,
    gap: 8,
  },
  submitButtonDisabled: {
    backgroundColor: '#94a3b8',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
});
