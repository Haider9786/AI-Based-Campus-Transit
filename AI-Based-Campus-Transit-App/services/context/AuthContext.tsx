import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import { authApi, User } from '../api/authApi';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string, type: 'student' | 'driver') => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log('[AuthContext] Starting...');
    
    // Always stop loading after 1 second max
    const timeout = setTimeout(() => {
      console.log('[AuthContext] Timeout - stopping loading');
      setLoading(false);
    }, 1000);
    
    // Try to get stored user
    authApi.getStoredUser().then((storedUser) => {
      console.log('[AuthContext] User:', storedUser ? 'found' : 'none');
      if (storedUser) {
        setUser(storedUser);
      }
    }).catch((err) => {
      console.error('[AuthContext] Error:', err);
    }).finally(() => {
      clearTimeout(timeout);
      setLoading(false);
    });
    
    return () => clearTimeout(timeout);
  }, []);

  const login = async (email: string, password: string, type: 'student' | 'driver') => {
    const data = type === 'student' 
      ? await authApi.loginStudent(email, password)
      : await authApi.loginDriver(email, password);
    
    setUser(data.user);
    setLoading(false);
  };

  const logout = async () => {
    await authApi.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      login, 
      logout, 
      loading, 
      isAuthenticated: !!user 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
