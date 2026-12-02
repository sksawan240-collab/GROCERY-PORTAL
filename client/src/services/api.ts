import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('greencart_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const hadToken = Boolean(localStorage.getItem('greencart_token'));
      if (hadToken && !window.location.pathname.startsWith('/login')) {
        localStorage.removeItem('greencart_token');
        localStorage.removeItem('greencart_user');
      }
    }
    return Promise.reject(error);
  }
);

export function resolveImageUrl(path?: string): string {
  if (!path) {
    return 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80';
  }
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const backendOrigin = (import.meta.env.VITE_SOCKET_URL || '').replace(/\/$/, '');
  return `${backendOrigin}${path.startsWith('/') ? path : `/${path}`}`;
}
