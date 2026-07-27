import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Platform, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ProfileModal from './ProfileModal';

interface ProfileHeaderProps {
  userType?: 'student' | 'driver';
  userName?: string;
  userEmail?: string;
  onLogout?: () => void;
  title?: string;
  showBackButton?: boolean;
}

export default function ProfileHeader({ 
  userType = 'student', 
  userName, 
  userEmail,
  onLogout,
  title,
  showBackButton,
}: ProfileHeaderProps) {
  const [showProfile, setShowProfile] = useState(false);

  return (
    <>
      <View style={styles.container}>
        {title ? null : null}
        <TouchableOpacity 
          style={styles.profileButton}
          onPress={() => setShowProfile(true)}
          activeOpacity={0.7}
        >
          <Ionicons name="person-circle-outline" size={32} color="#2563eb" />
        </TouchableOpacity>
      </View>
      
      <ProfileModal
        visible={showProfile}
        onClose={() => setShowProfile(false)}
        userType={userType}
        userName={userName}
        userEmail={userEmail}
        onLogout={onLogout}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? StatusBar.currentHeight || 44 : 16,
    right: 16,
    zIndex: 1000,
  },
  profileButton: {
    marginTop:22,
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
});
