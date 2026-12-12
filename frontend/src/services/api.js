import axios from 'axios';

function normalizeApiBase(raw) {
  const value = String(raw || '').trim().replace(/\/+$/, '');
  if (!value) return 'http://localhost:5000/api';
  if (value === '/api' || value.endsWith('/api')) return value;
  return `${value}/api`;
}

const runtimeBase = typeof window !== 'undefined' ? window.__API_URL__ : '';
const api = axios.create({ baseURL: normalizeApiBase(runtimeBase || import.meta.env.VITE_API_URL) });
api.interceptors.request.use(config => {
  const token = localStorage.getItem('gym-token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
export default api;
