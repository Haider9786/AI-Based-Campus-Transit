import AsyncStorage from '@react-native-async-storage/async-storage';
import { SERVER_BASE_URL } from './networkConfig';

const AI_BASE = `${SERVER_BASE_URL}/api/ai`;

async function aiClient(endpoint: string, options: RequestInit = {}) {
  const token = await AsyncStorage.getItem('token');
  const response = await fetch(`${AI_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'AI request failed');
  }
  return data;
}

export const mlApi = {
  runMaintenanceAnalysis: (body: Record<string, unknown> = {}) =>
    aiClient('/ml/maintenance/analyze', { method: 'POST', body: JSON.stringify(body) }),
  suggestStops: (body: Record<string, unknown> = {}) =>
    aiClient('/ml/stops/suggest', { method: 'POST', body: JSON.stringify(body) }),
  optimizeRoute: (body: Record<string, unknown>) =>
    aiClient('/ml/routes/optimize', { method: 'POST', body: JSON.stringify(body) }),
  listRuns: (limit = 20) => aiClient(`/ml/runs?limit=${limit}`),
};
