import { createContext, useContext, useState } from 'react';
import { apiRequest } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('skillbridge-user');
    return stored ? JSON.parse(stored) : null;
  });

  const register = async ({ name, email, password }) => {
    const account = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role: 'student' }),
    });
    localStorage.setItem('skillbridge-user', JSON.stringify(account));
    setUser(account);
  };

  const login = async ({ email, password }) => {
    const account = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('skillbridge-user', JSON.stringify(account));
    setUser(account);
  };

  const logout = () => {
    localStorage.removeItem('skillbridge-user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
