import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import { User } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  token: null,
  loading: true,
  login: () => {},
  logout: () => {},
  refreshUser: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('greencart_token'));
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem('greencart_user');
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState<boolean>(true);

  const refreshUser = useCallback(async () => {
    const savedToken = localStorage.getItem('greencart_token');
    if (!savedToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      localStorage.setItem('greencart_user', JSON.stringify(data.user));
      const socket = getSocket();
      socket.emit('join:user', data.user.id);
      socket.emit('join:role', data.user.role);
    } catch {
      localStorage.removeItem('greencart_token');
      localStorage.removeItem('greencart_user');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = (newToken: string, newUser: User) => {
    localStorage.setItem('greencart_token', newToken);
    localStorage.setItem('greencart_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    const socket = getSocket();
    socket.emit('join:user', newUser.id);
    socket.emit('join:role', newUser.role);
  };

  const logout = () => {
    localStorage.removeItem('greencart_token');
    localStorage.removeItem('greencart_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
