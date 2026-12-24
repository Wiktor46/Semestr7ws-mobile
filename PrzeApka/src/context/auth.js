import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getMeRequest, loginRequest, registerRequest } from '../services/api';
import {
  deleteStoredItem,
  getStoredItem,
  setStoredItem,
} from '../services/storage';

const TOKEN_KEY = 'przeapka_auth_token';
const USER_KEY = 'przeapka_auth_user';

const AuthContext = createContext(null);

function getTokenExpirationMs(jwt) {
  if (!jwt || typeof jwt !== 'string') return null;
  const parts = jwt.split('.');
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      '='
    );
    if (typeof globalThis.atob !== 'function') return null;
    const payload = JSON.parse(globalThis.atob(padded));
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

function mapUser(data) {
  return {
    callsign: data.callsign,
    firstName: data.firstName,
    lastName: data.lastName,
    qth: data.qth,
    role: data.role,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isRestoring, setIsRestoring] = useState(true);

  const clearSession = useCallback(async () => {
    setToken(null);
    setUser(null);
    await Promise.all([
      deleteStoredItem(TOKEN_KEY),
      deleteStoredItem(USER_KEY),
    ]);
  }, []);

  const applyAuthResponse = useCallback(async (data) => {
    const mappedUser = mapUser(data);
    setToken(data.token);
    setUser(mappedUser);
    await Promise.all([
      setStoredItem(TOKEN_KEY, data.token),
      setStoredItem(USER_KEY, JSON.stringify(mappedUser)),
    ]);
    return data;
  }, []);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      const [savedToken, savedUserRaw] = await Promise.all([
        getStoredItem(TOKEN_KEY),
        getStoredItem(USER_KEY),
      ]);

      if (!savedToken) return;

      const expMs = getTokenExpirationMs(savedToken);
      if (expMs !== null && expMs <= Date.now()) {
        await clearSession();
        return;
      }

      try {
        const me = await getMeRequest(savedToken);
        if (!active) return;
        const mappedUser = mapUser(me);
        setToken(savedToken);
        setUser(mappedUser);
        await setStoredItem(USER_KEY, JSON.stringify(mappedUser));
      } catch (err) {
        if (!active) return;
        if (err?.message === 'Brak połączenia z serwerem API.' && savedUserRaw) {
          try {
            setToken(savedToken);
            setUser(JSON.parse(savedUserRaw));
            return;
          } catch {
            // fall through to clear
          }
        }
        await clearSession();
      }
    }

    restoreSession().finally(() => {
      if (active) setIsRestoring(false);
    });

    return () => {
      active = false;
    };
  }, [clearSession]);

  useEffect(() => {
    if (!token) return;
    const expMs = getTokenExpirationMs(token);
    if (expMs === null) return;

    const msLeft = expMs - Date.now();
    const delay = Math.max(0, msLeft);
    const timer = setTimeout(() => {
      clearSession();
    }, delay);

    return () => clearTimeout(timer);
  }, [token, clearSession]);

  async function login(callsign, password) {
    const data = await loginRequest(callsign, password);
    return applyAuthResponse(data);
  }

  async function register(payload) {
    const data = await registerRequest(payload);
    return applyAuthResponse(data);
  }

  function logout() {
    clearSession();
  }

  return (
    <AuthContext.Provider
      value={{ user, token, isRestoring, login, register, logout }}
    >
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
