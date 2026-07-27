import { useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { socketService } from '../api/socket';
import { useAuth } from '../context/AuthContext';

export function useRealtime() {
  const { user } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [liveBuses, setLiveBuses] = useState<any[]>([]);
  const [sosAlerts, setSosAlerts] = useState<any[]>([]);
  const [routeUpdates, setRouteUpdates] = useState<any[]>([]);
  
  // Data stores for real-time CRUD updates
  const [buses, setBuses] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [routes, setRoutes] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);

  // Helper to update array by ID
  const updateById = useCallback((prev: any[], id: string, newData: any) => {
    const exists = prev.find(item => item._id === id);
    if (exists) {
      return prev.map(item => item._id === id ? { ...item, ...newData } : item);
    }
    return [...prev, newData];
  }, []);

  // Helper to remove from array by ID
  const removeById = useCallback((prev: any[], id: string) => {
    return prev.filter(item => item._id !== id);
  }, []);

  // Socket connection - only connect when user is authenticated with valid token
  useEffect(() => {
    // Early return checks - don't attempt connection if missing auth data
    if (!user?.id) {
      console.log('[useRealtime] No user, skipping socket connection');
      return;
    }

    const connectSocket = async () => {
      try {
        const token = await AsyncStorage.getItem('token');
        if (!token) {
          console.log('[useRealtime] No token found, skipping socket connection');
          setIsConnected(false);
          return;
        }

        console.log('[useRealtime] Connecting socket for user:', user.id);
        const userType = user.rollNo ? 'student' : 'driver';
        const userId = user.id;

        await socketService.connect(userType, userId);
        setIsConnected(true);
        console.log('[useRealtime] Socket connected');

        // Listen for connection status
        const checkConnection = setInterval(() => {
          const connected = socketService.isConnected;
          setIsConnected(prev => {
            if (prev !== connected) {
              console.log('[useRealtime] Connection status changed:', connected);
            }
            return connected;
          });
        }, 5000);

        return () => {
          clearInterval(checkConnection);
        };
      } catch (err) {
        console.error('[useRealtime] Socket connection error:', err);
        setIsConnected(false);
      }
    };

    connectSocket();

    return () => {
      console.log('[useRealtime] Cleaning up socket connection');
      socketService.disconnect();
    };
  }, [user?.id, user?.rollNo]);

  useEffect(() => {
    if (!user || !isConnected) {
      console.log('[useRealtime] No user or not connected, skipping event listeners');
      return;
    }

    console.log('[useRealtime] Setting up event listeners for user:', user.id);

    // Listen for bus location updates (real-time tracking)
    socketService.onBusLocation((data) => {
      setLiveBuses((prev) => {
        const filtered = prev.filter(b => b.busId !== data.busId);
        return [...filtered, data];
      });
    });

    // Listen for student location updates
    socketService.onStudentLocation((data) => {
      console.log('[useRealtime] Student location received:', data);
      setStudents((prev) => {
        const exists = prev.find(s => s._id === data.studentId);
        if (exists) {
          return prev.map(s => s._id === data.studentId 
            ? { ...s, lastLocation: { coordinates: [data.lng, data.lat] }, lastLocationUpdatedAt: new Date() }
            : s
          );
        }
        return [...prev, {
          _id: data.studentId,
          name: data.name,
          rollNo: data.rollNo,
          code: data.code,
          lastLocation: { coordinates: [data.lng, data.lat] },
          lastLocationUpdatedAt: new Date(),
        }];
      });
    });

    // Listen for SOS alerts
    socketService.onSOSAlert((data) => {
      setSosAlerts((prev) => [data, ...prev]);
    });

    // Listen for SOS updates
    socketService.onSOSUpdated((data) => {
      setSosAlerts((prev) => updateById(prev, data._id, data));
    });

    // Bus CRUD events
    socketService.onBusCreated((data) => {
      setBuses((prev) => [...prev, data]);
    });
    socketService.onBusUpdated((data) => {
      setBuses((prev) => updateById(prev, data._id, data));
      setLiveBuses((prev) => updateById(prev, data._id, data));
    });
    socketService.onBusDeleted((data) => {
      setBuses((prev) => removeById(prev, data._id));
      setLiveBuses((prev) => removeById(prev, data._id));
    });

    // Driver CRUD events
    socketService.onDriverCreated((data) => {
      setDrivers((prev) => [...prev, data]);
    });
    socketService.onDriverUpdated((data) => {
      setDrivers((prev) => updateById(prev, data._id, data));
    });
    socketService.onDriverDeleted((data) => {
      setDrivers((prev) => removeById(prev, data._id));
    });

    // Student CRUD events
    socketService.onStudentCreated((data) => {
      setStudents((prev) => [...prev, data]);
    });
    socketService.onStudentUpdated((data) => {
      setStudents((prev) => updateById(prev, data._id, data));
    });
    socketService.onStudentDeleted((data) => {
      setStudents((prev) => removeById(prev, data._id));
    });

    // Route CRUD events
    socketService.onRouteCreated((data) => {
      setRoutes((prev) => [...prev, data]);
    });
    socketService.onRouteUpdated((data) => {
      setRoutes((prev) => updateById(prev, data._id || data.routeId, data));
      setRouteUpdates((prev) => [data, ...prev]);
    });
    socketService.onRouteDeleted((data) => {
      setRoutes((prev) => removeById(prev, data._id));
    });

    // Assignment events
    socketService.onAssignmentCreated((data) => {
      setAssignments((prev) => [...prev, data]);
    });
    socketService.onDriverAssigned((data) => {
      console.log('[useRealtime] Driver assigned:', data);
      setAssignments((prev) => {
        // Remove existing assignment for this driver if any
        const filtered = prev.filter(a => a.driverId?._id !== data.driverId?._id);
        return [...filtered, data];
      });
    });
    socketService.onDriverUnassigned((data) => {
      console.log('[useRealtime] Driver unassigned:', data);
      setAssignments((prev) => {
        // Remove the assignment by ID
        return prev.filter(a => a._id !== data._id);
      });
    });

    // Complaint events
    socketService.onComplaintNew((data) => {
      setComplaints((prev) => [data.complaint || data, ...prev]);
    });
    socketService.onComplaintUpdated((data) => {
      setComplaints((prev) => updateById(prev, data._id, data));
    });

    // Fee payment events
    socketService.onFeeUpdated((data) => {
      // Fee updates are student-specific, handled by student ID
    });

    return () => {
      console.log('[useRealtime] Cleaning up event listeners');
      socketService.off('bus:location');
      socketService.off('student:location');
      socketService.off('sos:alert');
      socketService.off('sos:updated');
      socketService.off('bus:created');
      socketService.off('bus:updated');
      socketService.off('bus:deleted');
      socketService.off('driver:created');
      socketService.off('driver:updated');
      socketService.off('driver:deleted');
      socketService.off('student:created');
      socketService.off('student:updated');
      socketService.off('student:deleted');
      socketService.off('route:created');
      socketService.off('route:updated');
      socketService.off('route:deleted');
      socketService.off('route:assignment:created');
      socketService.off('driver:assigned');
      socketService.off('driver:unassigned');
      socketService.off('complaint:new');
      socketService.off('complaint:updated');
      socketService.off('fee:updated');
    };
  }, [user, isConnected, updateById, removeById]);

  return {
    isConnected,
    liveBuses,
    sosAlerts,
    routeUpdates,
    buses,
    drivers,
    students,
    routes,
    complaints,
    assignments,
    socket: socketService,
    // Helper to manually refresh data
    setBuses,
    setDrivers,
    setStudents,
    setRoutes,
    setComplaints,
  };
}
