import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { ensureCsrfCookie } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    try {
      const res = await api.get('/auth/me/');
      setUser(res.data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    ensureCsrfCookie().finally(fetchUser);
  }, [fetchUser]);

  const login = async (email, password) => {
    await ensureCsrfCookie();
    const res = await api.post('/auth/login/', { email, password });
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (payload) => {
    await ensureCsrfCookie();
    const res = await api.post('/auth/register/', payload);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    await api.post('/auth/logout/');
    setUser(null);
  };

  const updateProfile = async (payload) => {
    const res = await api.patch('/auth/me/', payload);
    setUser(res.data.user);
    return res.data.user;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile, refreshUser: fetchUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
