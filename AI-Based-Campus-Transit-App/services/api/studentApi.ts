import client from './client';

export interface QRCode {
  _id: string;
  studentId: string;
  qrToken: string;
  expiresAt: string;
  isActive: boolean;
}

export interface Route {
  _id: string;
  code: string;
  name: string;
  description: string;
  distanceKm: number;
  isActive: boolean;
}

export interface Absence {
  _id: string;
  studentId: string;
  routeId: string;
  date: string;
  shift: 'morning' | 'evening';
  reason: string;
  note?: string;
  markedVia: string;
}

export const studentApi = {
  getQRCode: (): Promise<{ success: boolean; qrCode: QRCode }> => 
    client('/student/qr-code'),
  
  getRoutes: (): Promise<{ 
    success: boolean; 
    route: Route; 
    trips: any[]; 
    pickupStop: string; 
    dropoffStop: string;
  }> => client('/student/routes'),
  
  markAbsence: (
    routeId: string, 
    date: string, 
    shift: 'morning' | 'evening', 
    reason: string, 
    note?: string
  ): Promise<{ success: boolean; absence: Absence }> => 
    client('/student/absence', {
      method: 'POST',
      body: JSON.stringify({ routeId, date, shift, reason, note }),
    }),
  
  submitSOS: (
    busId: string, 
    location: { latitude: number; longitude: number }, 
    addressText: string
  ): Promise<{ success: boolean; sos: any }> => 
    client('/student/sos', {
      method: 'POST',
      body: JSON.stringify({ busId, location, addressText }),
    }),
  
  submitComplaint: (
    busId: string,
    routeId: string,
    category: string,
    priority: 'low' | 'medium' | 'high',
    description: string
  ): Promise<{ success: boolean; complaint: any }> =>
    client('/student/complaint', {
      method: 'POST',
      body: JSON.stringify({ busId, routeId, category, priority, description }),
    }),
};
