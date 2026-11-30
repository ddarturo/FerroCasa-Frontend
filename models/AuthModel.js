import { apiRequest } from './ApiClient.js';

const TOKEN_KEY = 'ferrocasa_jwt_token';
const USER_KEY = 'ferrocasa_user';

/**
 * AuthModel - Gestión de sesión JWT, login, registro y roles en cliente
 */
export const AuthModel = {
  getToken() {
    return localStorage.getItem(TOKEN_KEY);
  },

  getUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  saveSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    window.dispatchEvent(new CustomEvent('authUpdated', { detail: { user } }));
  },

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    window.dispatchEvent(new CustomEvent('authUpdated', { detail: { user: null } }));
  },

  isAuthenticated() {
    return Boolean(this.getToken() && this.getUser());
  },

  isAdmin() {
    const user = this.getUser();
    if (!user) return false;
    return user.role === 'admin' || (Array.isArray(user.roles) && user.roles.includes('admin'));
  },

  async login(identifier, password) {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    this.saveSession(res.token, res.user);
    return res;
  },

  async register(data) {
    const res = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    this.saveSession(res.token, res.user);
    return res;
  },

  async refreshProfile() {
    const res = await apiRequest('/auth/me');
    if (res.user) {
      localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    }
    return res.user;
  },
};
