import { io } from 'socket.io-client';
import { API_BASE } from './api';

// Extract base URL without /api path
const SOCKET_URL = API_BASE.replace('/api', '');

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
  }

  // Get the actual socket instance for debugging
  getSocket() {
    return this.socket;
  }

  // Check if socket is connected
  get connected() {
    return this.socket?.connected || false;
  }

  connect(token) {
    if (this.socket) return;

    this.socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      auth: { token },
    });

    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket.id);
      this.isConnected = true;
      
      // Join admin room
      this.socket.emit('join:admin');
    });

    this.socket.on('disconnect', () => {
      console.log('Socket disconnected');
      this.isConnected = false;
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  // Listen for SOS alerts
  onSOSAlert(callback) {
    this.socket?.on('sos:alert', callback);
  }

  // Listen for SOS updates
  onSOSUpdated(callback) {
    this.socket?.on('sos:updated', callback);
  }

  // Listen for dashboard updates
  onDashboardUpdate(callback) {
    this.socket?.on('dashboard:update', callback);
  }

  // Listen for AI/ML events
  onMaintenanceAlerts(callback) {
    this.socket?.on('maintenance:alerts', callback);
  }
  onStopSuggestions(callback) {
    this.socket?.on('stops:suggestions', callback);
  }
  onRouteOptimized(callback) {
    this.socket?.on('route:optimized', callback);
  }

  // Listen for bus location updates
  onBusLocation(callback) {
    this.socket?.on('bus:location', callback);
  }

  // Listen for student location updates
  onStudentLocation(callback) {
    this.socket?.on('student:location', callback);
  }

  // Listen for bus CRUD
  onBusCreated(callback) {
    this.socket?.on('bus:created', callback);
  }
  onBusUpdated(callback) {
    this.socket?.on('bus:updated', callback);
  }
  onBusDeleted(callback) {
    this.socket?.on('bus:deleted', callback);
  }

  // Listen for driver CRUD
  onDriverCreated(callback) {
    this.socket?.on('driver:created', callback);
  }
  onDriverUpdated(callback) {
    this.socket?.on('driver:updated', callback);
  }
  onDriverDeleted(callback) {
    this.socket?.on('driver:deleted', callback);
  }
  onDriverActivated(callback) {
    this.socket?.on('driver:activated', callback);
  }

  // Listen for student CRUD
  onStudentCreated(callback) {
    this.socket?.on('student:created', callback);
  }
  onStudentUpdated(callback) {
    this.socket?.on('student:updated', callback);
  }
  onStudentDeleted(callback) {
    this.socket?.on('student:deleted', callback);
  }
  onStudentActivated(callback) {
    this.socket?.on('student:activated', callback);
  }

  // Listen for route CRUD
  onRouteCreated(callback) {
    this.socket?.on('route:created', callback);
  }
  onRouteUpdated(callback) {
    this.socket?.on('route:updated', callback);
  }
  onRouteDeleted(callback) {
    this.socket?.on('route:deleted', callback);
  }

  // Listen for complaints
  onComplaintNew(callback) {
    this.socket?.on('complaint:new', callback);
  }
  onComplaintUpdated(callback) {
    this.socket?.on('complaint:updated', callback);
  }

  // Generic on method for dynamic event handling
  on(event, callback) {
    this.socket?.on(event, callback);
  }

  // Remove listener
  off(event) {
    this.socket?.off(event);
  }
}

export const socketService = new SocketService();
