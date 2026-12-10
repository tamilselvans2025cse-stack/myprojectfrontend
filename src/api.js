import { supabase } from './supabase.js';

const API_BASE_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, '');
export const AUTH_SESSION_EXPIRED_EVENT = 'demoapp:auth-session-expired';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function getApiUrl(path) {
  if (!API_BASE_URL) {
    throw new Error('The API URL is not configured. Set VITE_API_URL in .env.local.');
  }
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export async function apiRequest(path, { accessToken, ...options } = {}) {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  let response;
  try {
    response = await fetch(getApiUrl(path), { ...options, headers });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error('Could not reach the backend. Check that it is running and try again.');
    }
    throw error;
  }

  const responseText = await response.text();
  let data = null;
  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      if (response.ok) {
        throw new Error('The backend returned an invalid response.');
      }
    }
  }

  if (!response.ok) {
    if (response.status === 401 && accessToken) {
      window.dispatchEvent(new Event(AUTH_SESSION_EXPIRED_EVENT));
    }
    throw new ApiError(
      data?.error || data?.message || `The request failed (${response.status}).`,
      response.status,
    );
  }

  return data;
}

export async function authenticatedRequest(path, options = {}) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    throw new ApiError('Your session has expired. Please sign in again.', 401);
  }

  return apiRequest(path, { ...options, accessToken: session.access_token });
}
