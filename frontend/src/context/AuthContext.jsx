import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('araku_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('araku_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/api/auth/me')
      .then((res) => {
        setUser(res.user);
        localStorage.setItem('araku_user', JSON.stringify(res.user));
      })
      .catch(() => {
        localStorage.removeItem('araku_token');
        localStorage.removeItem('araku_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const persistSession = (token, nextUser) => {
    localStorage.setItem('araku_token', token);
    localStorage.setItem('araku_user', JSON.stringify(nextUser));
    setUser(nextUser);
  };

  const loginWithEmail = async (email, password) => {
    const data = await api.post('/api/auth/login', { email, password });
    persistSession(data.token, data.user);
    return data.user;
  };

  const loginWithGoogle = async (payload) => {
    const data = await api.post('/api/auth/google', payload);
    persistSession(data.token, data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await api.post('/api/auth/register', payload);
    persistSession(data.token, data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('araku_token');
    localStorage.removeItem('araku_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'super_admin',
        loginWithEmail,
        loginWithGoogle,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
