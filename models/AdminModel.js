import { apiRequest } from './ApiClient.js';

/**
 * AdminModel - Consulta de todas las tablas para el panel administrativo
 */
export const AdminModel = {
  async getAllTables() {
    const res = await apiRequest('/admin/tablas');
    return res.data;
  },
};
