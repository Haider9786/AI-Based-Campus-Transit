import Constants from 'expo-constants';
import { Platform } from 'react-native';

function inferHostFromExpo() {
  const hostUri = Constants.expoConfig?.hostUri || Constants.manifest2?.extra?.expoGo?.debuggerHost;
  if (!hostUri) return null;
  return hostUri.split(':')[0];
}

export function getServerBaseUrl() {
  const explicit = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (explicit) return explicit;

  const inferredHost = inferHostFromExpo();
  if (inferredHost) return `http://${inferredHost}:5000`;

  if (Platform.OS === 'android') return 'http://192.168.1.148:5000';
  return 'http://127.0.0.1:5000';
}

export const SERVER_BASE_URL = getServerBaseUrl();
