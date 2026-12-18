import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import http, {
  clearSessionTransport,
  refreshSession,
  setAccessToken,
  setSessionIdentity,
} from '../api/http.js';
import { AuthContext } from './AuthContextValue.js';

const LOGOUT_STORAGE_KEY = 'coachpnl:logout';
const LOGOUT_CHANNEL_NAME = 'coachpnl-session';

function broadcastLogout() {
  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel(LOGOUT_CHANNEL_NAME);
    channel.postMessage('logout');
    channel.close();
  }
  try {
    localStorage.setItem(LOGOUT_STORAGE_KEY, String(Date.now()));
  } catch {
    window.dispatchEvent(new Event('coachpnl:logout'));
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');
  const operationVersion = useRef(0);

  useEffect(() => {
    let active = true;
    const version = operationVersion.current;

    const clearSession = () => {
      operationVersion.current += 1;
      clearSessionTransport();
      setUser(null);
      setStatus('anonymous');
    };

    const handleAuthExpired = () => clearSession();
    const handleStorage = (event) => {
      if (event.key === LOGOUT_STORAGE_KEY) clearSession();
    };
    const handleLogout = () => clearSession();
    const channel =
      typeof BroadcastChannel === 'undefined'
        ? null
        : new BroadcastChannel(LOGOUT_CHANNEL_NAME);
    if (channel) channel.onmessage = clearSession;

    window.addEventListener('coachpnl:auth-expired', handleAuthExpired);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('coachpnl:logout', handleLogout);
    refreshSession()
      .then((session) => {
        if (!active || version !== operationVersion.current) return;
        setSessionIdentity(session.user.id);
        setAccessToken(session.accessToken);
        setUser(session.user);
        setStatus('authenticated');
      })
      .catch(() => {
        if (active && version === operationVersion.current) clearSession();
      });

    return () => {
      active = false;
      window.removeEventListener('coachpnl:auth-expired', handleAuthExpired);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('coachpnl:logout', handleLogout);
      channel?.close();
    };
  }, []);

  const login = useCallback(async (credentials) => {
    operationVersion.current += 1;
    const requestVersion = operationVersion.current;
    clearSessionTransport();
    setUser(null);
    setStatus('loading');
    try {
      const { data } = await http.post('/auth/login', credentials);
      if (requestVersion !== operationVersion.current) {
        await http.post('/auth/logout');
        throw new Error('La solicitud de inicio de sesión quedó obsoleta');
      }
      setSessionIdentity(data.data.user.id);
      setAccessToken(data.data.accessToken);
      setUser(data.data.user);
      setStatus('authenticated');
      return data.data.user;
    } catch (error) {
      if (requestVersion === operationVersion.current) {
        setStatus('anonymous');
      }
      throw error;
    }
  }, []);

  const register = useCallback(async (details) => {
    const { data } = await http.post('/auth/register', details);
    return data.data;
  }, []);

  const logout = useCallback(async () => {
    operationVersion.current += 1;
    const revokeRequest = http.post('/auth/logout');
    clearSessionTransport();
    setUser(null);
    setStatus('anonymous');
    broadcastLogout();
    let revoked = true;
    try {
      await revokeRequest;
    } catch {
      revoked = false;
    }
    return revoked;
  }, []);

  const updateUser = useCallback((updatedUser) => {
    setUser((currentUser) =>
      currentUser ? { ...currentUser, ...updatedUser } : currentUser,
    );
  }, []);

  const value = useMemo(
    () => ({ user, status, login, register, logout, updateUser }),
    [user, status, login, register, logout, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
