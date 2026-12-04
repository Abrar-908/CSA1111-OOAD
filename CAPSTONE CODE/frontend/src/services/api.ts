import axios from 'axios';

// Base API URL uses relative path '/api' through Vite proxy, or direct backend from env
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Attach JWT access token automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hospital_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor to handle expired sessions
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token if invalid or expired
      localStorage.removeItem('hospital_token');
      localStorage.removeItem('hospital_user');
    }
    return Promise.reject(error);
  }
);

export default api;
