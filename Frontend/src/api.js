const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000';

export async function apiRequest(path, options = {}) {
  const storedUser = JSON.parse(localStorage.getItem('skillbridge-user') || 'null');
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (storedUser?.token) {
    headers.Authorization = `Bearer ${storedUser.token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'Request failed');
  }

  return data;
}
