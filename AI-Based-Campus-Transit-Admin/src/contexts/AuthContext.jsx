// src/context/AuthContext.jsx
import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);          // logged-in admin
  const [loading, setLoading] = useState(true);    // initial loading

  // Load user/token from localStorage on first render
  useEffect(() => {
    const savedUser = localStorage.getItem("adminUser");
    const savedToken = localStorage.getItem("adminToken");

    if (savedUser && savedToken) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  // BASE URL of your backend
  const API_BASE = "http://localhost:5000";

  // Login function called from your Login page
  const login = async (email, password) => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        // backend may send { message: "Invalid email or password" }
        return {
          success: false,
          message: data.message || "Login failed",
        };
      }

      // Save token + admin data
      localStorage.setItem("adminToken", data.token);
      localStorage.setItem("adminUser", JSON.stringify(data.admin));

      setUser(data.admin);

      return { success: true };
    } catch (err) {
      console.error("Login error:", err);
      return {
        success: false,
        message: "Unable to connect to server",
      };
    }
  };

  const logout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");
    setUser(null);
  };

  const isAuthenticated = !!user;

  return (
    <AuthContext.Provider
      value={{ user, loading, isAuthenticated, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
