import axios from 'axios';
import {
  clearPrivateData,
  isAuthEndpoint,
  sessionState,
} from './sessionState.js';

const http = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshInFlight = null;

export function setAccessToken(token) {
  sessionState.setAccessToken(token);
  if (token) {
    http.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete http.defaults.headers.common.Authorization;
  }
}

export function setSessionIdentity(userId) {
  const changed = sessionState.setIdentity(userId);
  if (changed) {
    setAccessToken(null);
    clearPrivateData();
  }
}

export function clearSessionTransport() {
  sessionState.clear();
  setAccessToken(null);
  clearPrivateData();
}

export function refreshSession() {
  if (!refreshInFlight) {
    refreshInFlight = http
      .post('/auth/refresh', {}, { _sessionBound: true })
      .then(({ data }) => {
        const session = data?.data;
        if (
          typeof session?.accessToken !== 'string' ||
          session.accessToken.length === 0 ||
          !session.user
        ) {
          throw new Error('La respuesta de renovación no contiene una sesión válida');
        }
        if (session.user.id !== sessionState.userId) {
          setSessionIdentity(session.user.id);
        }
        setAccessToken(session.accessToken);
        return session;
      })
      .catch((error) => {
        clearSessionTransport();
        window.dispatchEvent(new Event('coachpnl:auth-expired'));
        throw error;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }

  return refreshInFlight;
}

http.interceptors.request.use((config) => {
  sessionState.prepareRequest(config);
  if (sessionState.accessToken && !isAuthEndpoint(config.url)) {
    config.headers.Authorization = `Bearer ${sessionState.accessToken}`;
  } else if (config.headers?.delete) {
    config.headers.delete('Authorization');
  } else if (config.headers) {
    delete config.headers.Authorization;
  }
  return config;
});

http.interceptors.response.use(
  (response) => {
    sessionState.completeRequest(response.config);
    if (!sessionState.isCurrent(response.config)) {
      throw new axios.CanceledError('La respuesta pertenece a otra sesión');
    }
    return response;
  },
  async (error) => {
    const request = error.config;
    sessionState.completeRequest(request);

    if (
      error.response?.status !== 401 ||
      !request ||
      request._retry ||
      isAuthEndpoint(request.url) ||
      !sessionState.isCurrent(request)
    ) {
      return Promise.reject(error);
    }

    request._retry = true;

    try {
      const session = await refreshSession();
      if (!sessionState.isCurrent(request)) {
        return Promise.reject(new axios.CanceledError('La sesión cambió durante la renovación'));
      }
      request.headers.Authorization = `Bearer ${session.accessToken}`;
      return http(request);
    } catch (refreshError) {
      return Promise.reject(refreshError);
    }
  },
);

export default http;
