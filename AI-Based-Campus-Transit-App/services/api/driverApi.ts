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

export const driverApi = {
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
};
