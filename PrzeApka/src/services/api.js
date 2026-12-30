import { Platform } from 'react-native';
import Constants from 'expo-constants';

const expoHost = Constants.expoConfig?.hostUri?.split(':')[0];

const DEFAULT_BASE_URL =
  Platform.OS === 'web'
    ? 'http://localhost:5011/api'
    : expoHost
      ? `http://${expoHost}:5011/api`
      : Platform.OS === 'android'
        ? 'http://10.0.2.2:5011/api'
        : 'http://localhost:5011/api';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || DEFAULT_BASE_URL;

async function request(endpoint, options = {}, token = null) {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error('Brak połączenia z serwerem API.');
  }

  if (response.status === 204) {
    return null;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(data?.message || `Błąd serwera (${response.status})`);
  }

  return data;
}

export function loginRequest(callsign, password) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      callsign: callsign.trim().toUpperCase(),
      password,
    }),
  });
}

export function registerRequest({ callsign, firstName, lastName, qth, password }) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      callsign: callsign.trim().toUpperCase(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      qth: qth.trim(),
      password,
    }),
  });
}

export function getMeRequest(token) {
  return request('/auth/me', {}, token);
}

export function getRepeaters(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, String(value));
    }
  });
  const qs = params.toString();
  return request(`/repeaters${qs ? `?${qs}` : ''}`);
}

export function getRepeater(id) {
  return request(`/repeaters/${id}`);
}

export function getRepeaterQsos(id) {
  return request(`/repeaters/${id}/qsos`);
}

export function getRepeaterRating(id, token = null) {
  return request(`/repeaters/${id}/rating`, {}, token);
}

export function rateRepeater(id, isPositive, token) {
  return request(
    `/repeaters/${id}/rating`,
    {
      method: 'POST',
      body: JSON.stringify({ isPositive }),
    },
    token
  );
}

export function addQso(repeaterId, payload, token) {
  return request(
    `/repeaters/${repeaterId}/qsos`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
}

export function proposeRepeater(payload, token) {
  return request(
    '/proposals',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
}

export function sendFeedback({ subject, message, contactEmail }, token) {
  return request(
    '/feedback',
    {
      method: 'POST',
      body: JSON.stringify({
        subject: subject.trim(),
        message: message.trim(),
        contactEmail: contactEmail?.trim() || null,
      }),
    },
    token
  );
}
