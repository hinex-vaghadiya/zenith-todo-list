// Bulletproof dynamic API base resolution: works with local Vite port 5173, direct server port 5000, or production routing
const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:5000/api'
  : '/api';

// Utility to fetch headers with optional JWT authorization
const getHeaders = () => {
  const token = localStorage.getItem('zenith_token');
  const headers = {
    'Content-Type': 'application/json'
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

// Generic request wrapper
const request = async (endpoint, options = {}) => {
  const url = `${API_BASE}${endpoint}`;
  const config = {
    ...options,
    headers: {
      ...getHeaders(),
      ...options.headers
    }
  };
  
  try {
    const response = await fetch(url, config);
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Network request failed');
    }
    
    return data;
  } catch (error) {
    console.error(`[API Error] Request failed on ${endpoint}:`, error.message);
    throw error;
  }
};

export const api = {
  // Authentication
  auth: {
    checkStatus: () => request('/auth/status'),
    setup: (pin) => request('/auth/setup', {
      method: 'POST',
      body: JSON.stringify({ pin })
    }),
    login: (pin) => request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ pin })
    }),
    getMe: () => request('/auth/me')
  },
  
  // Tasks
  tasks: {
    getAll: () => request('/tasks'),
    create: (taskData) => request('/tasks', {
      method: 'POST',
      body: JSON.stringify(taskData)
    }),
    update: (id, taskData) => request(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(taskData)
    }),
    toggle: (id, localDate) => request(`/tasks/${id}/toggle`, {
      method: 'PATCH',
      body: JSON.stringify({ localDate })
    }),
    skip: (id, localDate) => request(`/tasks/${id}/skip`, {
      method: 'PATCH',
      body: JSON.stringify({ localDate })
    }),
    focus: (id, minutes) => request(`/tasks/${id}/focus`, {
      method: 'PATCH',
      body: JSON.stringify({ minutes })
    }),
    archive: (id) => request(`/tasks/${id}`, {
      method: 'DELETE'
    })
  },
  
  // Analytics & History
  analytics: {
    getHeatmap: () => request('/history/heatmap'),
    getPunctuality: () => request('/history/punctuality'),
    getFocusStats: () => request('/history/focus'),
    getInsights: () => request('/history/insights')
  }
};
