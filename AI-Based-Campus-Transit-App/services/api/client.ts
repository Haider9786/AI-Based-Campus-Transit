import AsyncStorage from '@react-native-async-storage/async-storage';
import { SERVER_BASE_URL } from './networkConfig';

const API_BASE = `${SERVER_BASE_URL}/api/mobile`;

const client = async (endpoint: string, options: RequestInit = {}) => {
  const token = await AsyncStorage.getItem('token');
  console.log('[API Client] Token exists:', !!token, 'Endpoint:', endpoint);
  
  const config: RequestInit = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers,
    },
  };
  
  console.log('[API Client] Request headers:', Object.keys(config.headers || {}));
  
  const response = await fetch(`${API_BASE}${endpoint}`, config);
  
  if (response.status === 401) {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
  }
  
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.message || 'Request failed');
  }
  
  return data;
};

export default client;
export { API_BASE };
