import { io, Socket } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SERVER_BASE_URL } from './networkConfig';

const SOCKET_URL = SERVER_BASE_URL;

class SocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 3000;

  // Check if socket is connected
  get isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  async connect(userType: 'student' | 'driver', userId: string): Promise<Socket | null> {
    try {
      const token = await AsyncStorage.getItem('token');

      if (!token) {
        console.log('[Socket] No token available, skipping connection');
        return null;
      }

      console.log('[Socket] Connecting to:', SOCKET_URL);
      console.log('[Socket] Connecting with token:', token.substring(0, 20) + '...');

      this.socket = io(SOCKET_URL, {
        transports: ['polling', 'websocket'],
        auth: {
          token: token
        },
        reconnection: true,
        reconnectionAttempts: this.maxReconnectAttempts,
        reconnectionDelay: this.reconnectDelay,
        timeout: 20000,
        upgrade: true
      });

    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket?.id);
      this.reconnectAttempts = 0;

      if (userType === 'student') {
        this.socket?.emit('join:student', userId);
        console.log('[Socket] Joined student room:', userId);
      } else if (userType === 'driver') {
        this.socket?.emit('join:driver', userId);
        console.log('[Socket] Joined driver room:', userId);
      }
    });

    this.socket.on('connect_error', (error) => {
      this.reconnectAttempts++;
      console.error('[Socket] Connection error:', error.message);
      console.error('[Socket] Error details:', error);
      console.error('[Socket] Server URL:', SOCKET_URL);
      console.error('[Socket] Reconnect attempt:', this.reconnectAttempts, '/', this.maxReconnectAttempts);

      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        console.error('[Socket] Max reconnection attempts reached. Please check your network connection and ensure backend server is running.');
      }
    });

    this.socket.on('disconnect', (reason) => {
      console.log('[Socket] Disconnected:', reason);
      if (reason === 'io server disconnect') {
        // Server disconnected the socket, reconnect manually
        console.log('[Socket] Server disconnected, reconnecting...');
        this.socket?.connect();
      }
    });

    this.socket.on('error', (error) => {
      console.error('[Socket] Socket error:', error);
      console.error('[Socket] Error type:', error?.type || 'unknown');
      console.error('[Socket] Error description:', error?.description || 'no description');
    });

    return this.socket;
    } catch (error) {
      console.error('[Socket] Connection error:', error);
      return null;
    }
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.reconnectAttempts = 0;
    }
  }

  joinBusTracking(busId: string): void {
    this.socket?.emit('join:bus', busId);
  }

  // Student: Listen for bus location updates
  onBusLocation(callback: (data: any) => void): void {
    this.socket?.on('bus:location', callback);
  }

  // Listen for student location updates
  onStudentLocation(callback: (data: any) => void): void {
    this.socket?.on('student:location', callback);
  }

  // Driver: Send location update
  sendLocationUpdate(data: {
    busId: string;
    lat: number;
    lng: number;
    speed?: number;
    timestamp: string;
  }): void {
    this.socket?.emit('location:update', data);
  }

  // Student: Trigger SOS via socket
  triggerSOS(data: {
    type: string;
    location: { latitude: number; longitude: number };
    message?: string;
  }): void {
    this.socket?.emit('sos:trigger', data);
  }

  // Listen for SOS alerts
  onSOSAlert(callback: (data: any) => void): void {
    this.socket?.on('sos:alert', callback);
  }

  // Listen for route empty notifications
  onRouteEmpty(callback: (data: any) => void): void {
    this.socket?.on('route:empty', callback);
  }

  // Listen for trip status updates
  onTripStatusUpdate(callback: (data: any) => void): void {
    this.socket?.on('trip:status_update', callback);
  }

  // Bus CRUD events
  onBusCreated(callback: (data: any) => void): void {
    this.socket?.on('bus:created', callback);
  }
  onBusUpdated(callback: (data: any) => void): void {
    this.socket?.on('bus:updated', callback);
  }
  onBusDeleted(callback: (data: any) => void): void {
    this.socket?.on('bus:deleted', callback);
  }

  // Driver CRUD events
  onDriverCreated(callback: (data: any) => void): void {
    this.socket?.on('driver:created', callback);
  }
  onDriverUpdated(callback: (data: any) => void): void {
    this.socket?.on('driver:updated', callback);
  }
  onDriverDeleted(callback: (data: any) => void): void {
    this.socket?.on('driver:deleted', callback);
  }

  // Student CRUD events
  onStudentCreated(callback: (data: any) => void): void {
    this.socket?.on('student:created', callback);
  }
  onStudentUpdated(callback: (data: any) => void): void {
    this.socket?.on('student:updated', callback);
  }
  onStudentDeleted(callback: (data: any) => void): void {
    this.socket?.on('student:deleted', callback);
  }

  // Route CRUD events
  onRouteCreated(callback: (data: any) => void): void {
    this.socket?.on('route:created', callback);
  }
  onRouteUpdated(callback: (data: any) => void): void {
    this.socket?.on('route:updated', callback);
  }
  onRouteDeleted(callback: (data: any) => void): void {
    this.socket?.on('route:deleted', callback);
  }

  // Complaint events
  onComplaintNew(callback: (data: any) => void): void {
    this.socket?.on('complaint:new', callback);
  }
  onComplaintUpdated(callback: (data: any) => void): void {
    this.socket?.on('complaint:updated', callback);
  }

  // Fee payment events
  onFeeUpdated(callback: (data: any) => void): void {
    this.socket?.on('fee:updated', callback);
  }

  // Student status updates for driver
  onStudentStatusUpdated(callback: (data: any) => void): void {
    this.socket?.on('student:status:updated', callback);
  }

  offStudentStatusUpdated(callback?: (data: any) => void): void {
    this.socket?.off('student:status:updated', callback);
  }

  onStudentScheduleUpdated(callback: (data: any) => void): void {
    this.socket?.on('student:schedule:updated', callback);
  }

  offStudentScheduleUpdated(callback?: (data: any) => void): void {
    this.socket?.off('student:schedule:updated', callback);
  }

  // AI/ML events
  onMaintenanceAlerts(callback: (data: any) => void): void {
    this.socket?.on('maintenance:alerts', callback);
  }
  onStopSuggestions(callback: (data: any) => void): void {
    this.socket?.on('stops:suggestions', callback);
  }
  onRouteOptimized(callback: (data: any) => void): void {
    this.socket?.on('route:optimized', callback);
  }

  // SOS events
  onSOSUpdated(callback: (data: any) => void): void {
    this.socket?.on('sos:updated', callback);
  }

  // Assignment events
  onAssignmentCreated(callback: (data: any) => void): void {
    this.socket?.on('route:assignment:created', callback);
  }

  onDriverAssigned(callback: (data: any) => void): void {
    this.socket?.on('driver:assigned', callback);
  }

  onDriverUnassigned(callback: (data: any) => void): void {
    this.socket?.on('driver:unassigned', callback);
  }

  // Payment verification events
  onPaymentVerified(callback: (data: any) => void): void {
    console.log('[Socket] Setting up payment:verified listener');
    this.socket?.on('payment:verified', (data) => {
      console.log('[Socket] payment:verified event received:', data);
      callback(data);
    });
  }

  // Generic off method to remove listeners
  off(event: string): void {
    this.socket?.off(event);
  }

  // Generic on method for custom events
  on(event: string, callback: (data: any) => void): void {
    this.socket?.on(event, callback);
  }
}

export const socketService = new SocketService();
