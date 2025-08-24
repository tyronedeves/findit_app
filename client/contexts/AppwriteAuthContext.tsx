import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppwriteService } from '@/services/appwriteService';
import { User } from '@shared/types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  loginWithPhone: (phone: string) => Promise<string>; // Returns userId for OTP verification
  verifyOTP: (userId: string, secret: string, otp: string) => Promise<void>;
  registerWithPhone: (phone: string, name: string) => Promise<string>; // Returns userId for OTP verification
  logout: () => Promise<void>;
  updateUserPrefs: (updates: Partial<{ phone: string }>) => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AppwriteAuthProvider');
  }
  return context;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const currentUser = await AppwriteService.getCurrentUser();
      setUser(currentUser);
    } catch (error) {
      console.log('No active session found');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const loggedInUser = await AppwriteService.login(email, password);
      setUser(loggedInUser);
    } catch (error) {
      throw error;
    }
  };

  const register = async (email: string, password: string, name: string) => {
    try {
      const newUser = await AppwriteService.register(email, password, name);
      setUser(newUser);
    } catch (error) {
      throw error;
    }
  };

  const loginWithPhone = async (phone: string) => {
    try {
      return await AppwriteService.createPhoneSession(phone);
    } catch (error) {
      throw error;
    }
  };

  const verifyOTP = async (userId: string, secret: string, otp: string) => {
    try {
      const user = await AppwriteService.verifyPhoneOTP(userId, secret, otp);
      setUser(user);
    } catch (error) {
      throw error;
    }
  };

  const registerWithPhone = async (phone: string, name: string) => {
    try {
      return await AppwriteService.registerWithPhone(phone, name);
    } catch (error) {
      throw error;
    }
  };

  const logout = async () => {
    try {
      await AppwriteService.logout();
      setUser(null);
    } catch (error) {
      throw error;
    }
  };

  const updateUserPrefs = async (updates: Partial<{ phone: string }>) => {
    try {
      await AppwriteService.updateUserPrefs(updates);
      
      // Refresh user data
      const updatedUser = await AppwriteService.getCurrentUser();
      setUser(updatedUser);
    } catch (error) {
      throw error;
    }
  };

  const value = {
    user,
    loading,
    login,
    register,
    loginWithPhone,
    verifyOTP,
    registerWithPhone,
    logout,
    updateUserPrefs,
    isAdmin: user?.isAdmin || false,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
