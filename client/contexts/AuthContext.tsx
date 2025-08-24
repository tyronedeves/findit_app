import React, { createContext, useContext, useEffect, useState } from 'react';
import { Models } from 'appwrite';
import { account } from '@/lib/appwrite';
import { User } from '@shared/types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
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
      // Check for current session in localStorage
      const currentUser = localStorage.getItem('findit_current_user');
      if (currentUser) {
        const userData = JSON.parse(currentUser);
        setUser(userData);
      }
    } catch (error) {
      console.log('No active session found');
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const { DataStorage } = await import('@/services/dataStorage');
      const existingUser = DataStorage.getUserByEmail(email);

      if (existingUser) {
        // For development: Allow any password for existing users
        // In production: implement proper password validation
        localStorage.setItem('findit_current_user', JSON.stringify(existingUser));
        setUser(existingUser);
      } else {
        throw new Error('Invalid credentials. Please register a new account or contact support.');
      }
    } catch (error) {
      throw error;
    }
  };

  const register = async (email: string, password: string, name: string) => {
    try {
      const { DataStorage } = await import('@/services/dataStorage');

      // Check if user already exists
      const existingUser = DataStorage.getUserByEmail(email);
      if (existingUser) {
        throw new Error('User with this email already exists');
      }

      // Create new user
      const newUser: User = {
        $id: 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
        name: name,
        email: email,
        isAdmin: false,
      };

      DataStorage.saveUser(newUser);
      localStorage.setItem('findit_current_user', JSON.stringify(newUser));
      setUser(newUser);
    } catch (error) {
      throw error;
    }
  };

  const logout = async () => {
    try {
      localStorage.removeItem('findit_current_user');
      setUser(null);
    } catch (error) {
      throw error;
    }
  };

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    isAdmin: user?.isAdmin || false,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
