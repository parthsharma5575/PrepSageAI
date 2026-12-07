import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [walkthroughOpen, setWalkthroughOpen] = useState(false);
  const [languages, setLanguages] = useState({
    en: { name: 'English', speech: 'en-US' },
  });

  const refreshMe = useCallback(async () => {
    try {
      const data = await api.getMe();
      setUser(data?.user || null);
      return data?.user || null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
    api.getLanguages()
      .then((langs) => {
        if (langs && typeof langs === 'object') setLanguages(langs);
      })
      .catch(() => {});
  }, [refreshMe]);

  const login = useCallback(async (email, password) => {
    const res = await api.login({ email, password });
    await refreshMe();
    return res;
  }, [refreshMe]);

  const register = useCallback(async (payload) => {
    return api.register(payload);
  }, []);

  const logout = useCallback(async () => {
    setWalkthroughOpen(false);
    try {
      await api.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const openWalkthrough = useCallback(() => {
    setWalkthroughOpen(true);
  }, []);

  const closeWalkthrough = useCallback(async (persist = true) => {
    setWalkthroughOpen(false);
    if (persist) {
      setUser((prev) => (prev ? { ...prev, tour_completed: true } : prev));
      try {
        const res = await api.setTourCompleted(true);
        if (res?.user) {
          setUser((prev) => (prev ? { ...prev, ...res.user } : res.user));
        }
      } catch {
        // Keep modal closed optimistically in current session
      }
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        languages,
        refreshMe,
        login,
        register,
        logout,
        walkthroughOpen,
        openWalkthrough,
        closeWalkthrough,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
