import React, { createContext, useContext, useState, useCallback } from 'react';
import { authApi } from '../services/api';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  sendOtp: (phone: string) => Promise<{ demoOtp: string; phone: string }>;
  verifyOtp: (phone: string, otp: string, name?: string) => Promise<void>;
  googleSignIn: (email: string, name: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = 'eventflow_token';
const USER_KEY = 'eventflow_user';

function readStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_KEY)
  );
  const [user, setUser] = useState<User | null>(() => readStoredUser());

  const persistSession = useCallback((nextUser: User, nextToken: string) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await authApi.login({ email, password });
      persistSession(res.user, res.token);
    },
    [persistSession]
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const res = await authApi.register({ name, email, password });
      persistSession(res.user, res.token);
    },
    [persistSession]
  );

  const sendOtp = useCallback(async (phone: string) => {
    const res = await authApi.sendOtp(phone);
    return { demoOtp: res.demoOtp, phone: res.phone };
  }, []);

  const verifyOtp = useCallback(
    async (phone: string, otp: string, name?: string) => {
      const res = await authApi.verifyOtp({ phone, otp, name });
      persistSession(res.user, res.token);
    },
    [persistSession]
  );

  const googleSignIn = useCallback(
    async (email: string, name: string) => {
      const res = await authApi.googleSignIn({ email, name });
      persistSession(res.user, res.token);
    },
    [persistSession]
  );

  const logout = useCallback(() => {
    const currentToken = localStorage.getItem(TOKEN_KEY);
    if (currentToken) {
      authApi.logout().catch(() => {});
    }
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        isAdmin: user?.role === 'ADMIN',
        login,
        register,
        sendOtp,
        verifyOtp,
        googleSignIn,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
