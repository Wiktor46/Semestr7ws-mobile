import { createContext, useContext, useState } from 'react';
import { loginRequest } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);

  async function login(callsign, password) {
    const data = await loginRequest(callsign, password);
    setToken(data.token);
    setUser({
      callsign: data.callsign,
      firstName: data.firstName,
      lastName: data.lastName,
      qth: data.qth,
      role: data.role,
    });
    return data;
  }

  function logout() {
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
