import client from './client';

export interface Assignment {
  _id: string;
  routeId: {
    _id: string;
    code: string;
    name: string;
  };
  busId: {
    _id: string;
    code: string;
    numberPlate: string;
    model: string;
    capacity: number;
  };
  effectiveFrom: string;
  isPrimary: boolean;
}

export interface Boarding {
  _id: string;
  studentId: {
    _id: string;
    name: string;
    rollNo: string;
  };
  routeStopId: {
    _id: string;
    stopName: string;
  };
  scannedAt: string;
  result: string;
}

export interface DriverProfile {
  _id: string;
  code: string;
  name: string;
  email: string;
  phone?: string;
  licenseNo?: string;
  licenseExpiry?: string;
  hireDate?: string;
  status?: string;
  shift?: string;
  assignedBusId?: {
    _id: string;
    code?: string;
    numberPlate?: string;
    model?: string;
    capacity?: number;
  } | null;
}

export interface SupportContact {
  name: string;
  email: string;
  phone: string | null;
  department: string | null;
  role: string;
}

export interface SupportInfo {
  primary: SupportContact | null;
  contacts: SupportContact[];
}

export interface DriverNotification {
  id: string;
  type: 'trip' | 'assignment' | 'maintenance' | 'info';
  title: string;
  message: string;
  time: string;
  priority?: string;
  isRead: boolean;
}

export interface DriverAccountSecurity {
  email: string | null;
  code: string | null;
  phone: string | null;
  status: string | null;
  licenseNo: string | null;
  licenseExpiry: string | null;
  licenseStatus: 'valid' | 'expiring' | 'expired' | 'unknown';
  hasPasswordSet: boolean;
  isTracking: boolean;
  assignedBus: { code: string | null; numberPlate: string | null } | null;
  hireDate: string | null;
  memberSince: string | null;
  lastUpdated: string | null;
}

export const driverApi = {
  getProfile: (): Promise<{
    success: boolean;
    driver: DriverProfile;
  }> => client('/driver/profile'),

  getAssignment: (): Promise<{ 
    success: boolean; 
    assignment: Assignment; 
    trip: any;
  }> => client('/driver/assignment'),
  
  updateLocation: (
    busId: string,
    location: { latitude: number; longitude: number },
    speedKph: number,
    heading: number,
    fuelLevelPct: number,
    odometerKm: number
  ): Promise<{ success: boolean }> =>
    client('/driver/location', {
      method: 'POST',
      body: JSON.stringify({ 
        busId, 
        location, 
        speedKph, 
        heading, 
        fuelLevelPct, 
        odometerKm 
      }),
    }),
  
  scanQR: (
    qrToken: string,
    busId: string,
    routeStopId: string
  ): Promise<{ 
    success: boolean; 
    boarding: any; 
    student: { _id: string; name: string; rollNo: string };
  }> =>
    client('/driver/scan', {
      method: 'POST',
      body: JSON.stringify({ qrToken, busId, routeStopId }),
    }),
  
  getBoardingHistory: (): Promise<{ 
    success: boolean; 
    boardings: Boarding[];
  }> => client('/driver/boarding'),
  
  updateTripStatus: (
    tripId: string,
    status: 'scheduled' | 'ongoing' | 'completed' | 'cancelled'
  ): Promise<{ success: boolean; trip: any }> =>
    client(`/driver/trip/${tripId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),
  
  // Get driver's trip history
  getTrips: (params?: { limit?: number; page?: number }): Promise<{
    success: boolean;
    trips: Array<{
      _id: string;
      route: { name: string; code: string };
      bus: { code: string; numberPlate: string; model: string };
      status: string;
      serviceDate: string;
      scheduledStartTime: string;
      scheduledEndTime: string;
      actualStartTime: string;
      actualEndTime: string;
      boardedCount: number;
      totalStudents: number;
      isDelayed: boolean;
    }>;
    stats: { total: number; completed: number; ongoing: number; scheduled: number };
    pagination: { page: number; limit: number; total: number; pages: number };
  }> => client(`/driver/trips?limit=${params?.limit || 30}&page=${params?.page || 1}`),
  
  // Get driver performance statistics
  getStats: (): Promise<{
    success: boolean;
    stats: {
      totalTrips: number;
      completedTrips: number;
      tripsThisMonth: number;
      totalStudentsServed: number;
      onTimePercentage: number;
      rating: number | null;
      experienceYears: number;
      licenseNo: string;
      licenseExpiry: string;
      hireDate: string;
    };
  }> => client('/driver/stats'),
  
  // Get driver's weekly schedule
  getSchedule: (): Promise<{
    success: boolean;
    schedule: {
      route: { _id: string; name: string; code: string };
      weeklySchedule: Array<{
        day: string;
        dayIndex: number;
        isToday: boolean;
        isActive: boolean;
        pickupTime: string | null;
        dropoffTime: string | null;
        pickupWindow: string | null;
        dropoffWindow: string | null;
        status: string;
      }>;
      today: {
        hasTrip: boolean;
        trip: {
          _id: string;
          status: string;
          scheduledStartTime: string;
          scheduledEndTime: string;
          boardedCount: number;
        } | null;
      };
    };
  }> => client('/driver/schedule'),
  
  // Get driver's document status
  getDocuments: (): Promise<{
    success: boolean;
    documents: Array<{
      type: string;
      name: string;
      number: string;
      expiryDate: string;
      status: 'valid' | 'expiring' | 'expired' | 'verified' | 'unknown';
      daysUntilExpiry: number;
      verifiedDate?: string;
      lastVerified?: string;
    }>;
  }> => client('/driver/documents'),

  getSupport: (): Promise<{
    success: boolean;
    support: SupportInfo;
  }> => client('/driver/support'),

  getNotifications: (): Promise<{
    success: boolean;
    notifications: DriverNotification[];
    unreadCount: number;
  }> => client('/driver/notifications'),

  getAccountSecurity: (): Promise<{
    success: boolean;
    security: DriverAccountSecurity;
  }> => client('/driver/account-security'),
};
