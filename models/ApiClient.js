/**
 * ApiClient - Modelo base para consumo REST con Fetch + JWT + manejo de errores (401, 403, 500, red)
 */
const isLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const DEFAULT_API_BASE = isLocalHost
  ? 'http://localhost:4000/api'
  : 'https://ferrocasa-reto2-api.onrender.com/api';

export function getApiBaseUrl() {
  const urlParam = new URLSearchParams(window.location.search).get('api');
  if (urlParam) return urlParam.replace(/\/$/, '');
  return localStorage.getItem('FERROCASA_API_URL') || DEFAULT_API_BASE;
}

export class ApiError extends Error {
  constructor(message, status, code, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest(endpoint, options = {}) {
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  const token = localStorage.getItem('ferrocasa_jwt_token');

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (networkErr) {
    throw new ApiError(
      'No se pudo conectar con el servidor API. Verifica que el backend esté activo (en Render puede tardar ~30s en despertar).',
      0,
      'NETWORK_ERROR'
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errMsg =
      payload?.error?.message ||
      (response.status === 401
        ? 'Tu sesión no es válida o ha expirado. Inicia sesión nuevamente.'
        : response.status === 403
          ? 'Acceso denegado: no tienes permisos suficientes para esta operación.'
          : response.status >= 500
            ? 'Error interno del servidor. Inténtalo nuevamente más tarde.'
            : 'Error en la solicitud.');

    if (response.status === 401 && !endpoint.includes('/auth/login')) {
      localStorage.removeItem('ferrocasa_jwt_token');
      localStorage.removeItem('ferrocasa_user');
    }

    throw new ApiError(
      errMsg,
      response.status,
      payload?.error?.code || `HTTP_${response.status}`,
      payload?.error?.details || null
    );
  }

  return payload;
}
