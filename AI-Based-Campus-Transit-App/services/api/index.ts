export { default as client, API_BASE } from './client';
export { authApi, type User, type AuthResponse } from './authApi';
export { studentApi, type QRCode, type Route, type Absence } from './studentApi';
export { driverApi, type Assignment, type Boarding } from './driverApi';
export { mlApi } from './mlApi';
export { socketService } from './socket';
