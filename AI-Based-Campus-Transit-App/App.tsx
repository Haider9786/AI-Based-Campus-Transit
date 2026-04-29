export interface User {
  id: string;
  name: string;
  email: string;
  studentId: string;
  role: 'student' | 'driver';
}

export default function App() {
  // This is a placeholder App component
  // The main app logic is handled by the Expo Router in app/_layout.tsx
  return null;
}
