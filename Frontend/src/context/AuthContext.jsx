
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

import { authAPI } from "../services/api";

const AuthContext = createContext(null);

function getTokenExpiry(token) {
  try {
    const payload = token.split(".")[1];
    const decoded = JSON.parse(
      atob(payload.replace(/-/g, "+").replace(/_/g, "/"))
    );

    return decoded.exp * 1000;
  } catch {
    return 0;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem("access_token");
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;

    async function initializeAuth() {
      const token = localStorage.getItem("access_token");

      if (!token || !(getTokenExpiry(token) > Date.now())) {
        localStorage.removeItem("access_token");

        if (active) setLoading(false);
        return;
      }

      try {
        const response = await authAPI.getProfile();

        if (active) {
          setUser(response.data.user || response.data);
        }
      } catch {
        if (active) logout();
      } finally {
        if (active) setLoading(false);
      }
    }

    initializeAuth();

    return () => {
      active = false;
    };
  }, [logout]);

  useEffect(() => {
    if (!user) return;

    const token = localStorage.getItem("access_token");
    const remainingTime = getTokenExpiry(token || "") - Date.now();

    if (!(remainingTime > 0)) {
      logout();
      return;
    }

    const timer = setTimeout(logout, remainingTime);

    return () => clearTimeout(timer);
  }, [user, logout]);

  async function login(email, password) {
    const response = await authAPI.login({
      email: email.trim(),
      password,
    });

    const token = response.data.access_token;

    if (!token || !(getTokenExpiry(token) > Date.now())) {
      throw new Error("Invalid authentication token.");
    }

    localStorage.setItem("access_token", token);

    try {
      const profile = await authAPI.getProfile();
      setUser(profile.data.user || profile.data);
      return profile.data;
    } catch (error) {
      logout();
      throw error;
    }
  }

  async function register(name, email, password) {
    await authAPI.register({
      name: name.trim(),
      email: email.trim(),
      password,
    });

    return login(email, password);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}
