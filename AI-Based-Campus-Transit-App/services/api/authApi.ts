import client from './client';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface User {
  id: string;
  code: string;
  name: string;
  email: string;
  phone?: string;
  department?: string;
  rollNo?: string;
  licenseNo?: string;
  assignedBusId?: string;
  status: string;
  paymentVerified?: boolean;
  defaultRouteId?: string;
}

export interface AuthResponse {
  success: boolean;
  token: string;
  user: User;
}

export const authApi = {
  // Student Auth
  loginStudent: async (email: string, password: string): Promise<AuthResponse> => {
    const data = await client('/student/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    await AsyncStorage.setItem('token', data.token);
    await AsyncStorage.setItem('user', JSON.stringify(data.user));
    return data;
  },
  
  registerStudent: async (data: { name: string; rollNo: string; email: string; phone?: string; department?: string; confirmPassword: string }): Promise<AuthResponse> => {
    const response = await client('/student/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (response.token) {
      await AsyncStorage.setItem('token', response.token);
      await AsyncStorage.setItem('user', JSON.stringify(response.user));
    }
    return response;
  },
  
  // Driver Auth
  loginDriver: async (email: string, password: string): Promise<AuthResponse> => {
    const data = await client('/driver/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    await AsyncStorage.setItem('token', data.token);
    await AsyncStorage.setItem('user', JSON.stringify(data.user));
    return data;
  },
  
  registerDriver: async (userData: {
    email: string;
    phone: string;
    licenseNo: string;
    confirmPassword: string;
  }): Promise<AuthResponse> => {
    const data = await client('/driver/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    await AsyncStorage.setItem('token', data.token);
    await AsyncStorage.setItem('user', JSON.stringify(data.user));
    return data;
  },
  
  logout: async (): Promise<void> => {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
  },
  
  getStoredUser: async (): Promise<User | null> => {
    try {
      const userData = await AsyncStorage.getItem('user');
      console.log('[authApi] getStoredUser result:', userData ? 'found' : 'null');
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('[authApi] getStoredUser error:', error);
      return null;
    }
  },
};
