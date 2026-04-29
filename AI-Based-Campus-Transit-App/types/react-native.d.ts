import * as React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';

declare global {
  namespace JSX {
    interface IntrinsicElements {
      view: React.ComponentProps<typeof View>;
      text: React.ComponentProps<typeof Text>;
      touchableOpacity: React.ComponentProps<typeof TouchableOpacity>;
      scrollView: React.ComponentProps<typeof ScrollView>;
    }
  }
}

export {};
