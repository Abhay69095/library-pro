import React, { createContext, useContext, useState, useEffect } from 'react';
import { IAdmin } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  admin: IAdmin | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  updateAdminProfile: (data: Partial<IAdmin>) => Promise<void>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [admin, setAdmin] = useState<IAdmin | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshMe = async () => {
    const token = localStorage.getItem('absontech_token') || localStorage.getItem('bibliotech_token');
    if (!token) {
      setAdmin(null);
      setIsLoading(false);
      return;
    }
    try {
      const res = await api.getMe();
      if (res.success && res.admin) {
        setAdmin(res.admin);
        localStorage.setItem('absontech_token', token);
      } else {
        localStorage.removeItem('absontech_token');
        localStorage.removeItem('bibliotech_token');
        setAdmin(null);
      }
    } catch {
      localStorage.removeItem('absontech_token');
      localStorage.removeItem('bibliotech_token');
      setAdmin(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshMe();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.login({ email, password });
    if (res.success && res.token) {
      localStorage.setItem('absontech_token', res.token);
      localStorage.removeItem('bibliotech_token');
      setAdmin(res.admin);
    }
  };

  const logout = () => {
    localStorage.removeItem('absontech_token');
    localStorage.removeItem('bibliotech_token');
    setAdmin(null);
  };

  const updateAdminProfile = async (data: Partial<IAdmin>) => {
    const res = await api.updateProfile(data);
    if (res.success && res.admin) {
      setAdmin(res.admin);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        admin,
        isAuthenticated: !!admin,
        isLoading,
        login,
        logout,
        updateAdminProfile,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
