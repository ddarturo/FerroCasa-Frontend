import { apiRequest } from './ApiClient.js';

/**
 * AdminModel - Consumo de tablas resumen, CRUD de las 35 entidades y Flujo Compras/Kardex
 */
export const AdminModel = {
  async getAllTables() {
    const res = await apiRequest('/admin/tablas');
    return res.data;
  },

  async getSchema() {
    const res = await apiRequest('/admin/schema');
    return res.data;
  },

  async listEntity(entity) {
    const res = await apiRequest(`/admin/entities/${encodeURIComponent(entity)}`);
    return res.data;
  },

  async createEntity(entity, data) {
    const res = await apiRequest(`/admin/entities/${encodeURIComponent(entity)}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async updateEntity(entity, id, data) {
    const res = await apiRequest(
      `/admin/entities/${encodeURIComponent(entity)}/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        body: JSON.stringify(data),
      }
    );
    return res.data;
  },

  async deleteEntity(entity, id) {
    const res = await apiRequest(
      `/admin/entities/${encodeURIComponent(entity)}/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
      }
    );
    return res.data;
  },

  async getPurchases() {
    const res = await apiRequest('/compras');
    return res.data || [];
  },

  async createPurchase(payload) {
    const res = await apiRequest('/compras', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async receivePurchase(id, bodCodigo = 'BOD1') {
    const res = await apiRequest(`/compras/${encodeURIComponent(id)}/recibir`, {
      method: 'POST',
      body: JSON.stringify({ bodCodigo }),
    });
    return res.data;
  },

  async getKardex(productoCodigo = 'ALL') {
    const qs =
      productoCodigo && productoCodigo !== 'ALL'
        ? `?producto=${encodeURIComponent(productoCodigo)}`
        : '';
    const res = await apiRequest(`/compras/kardex${qs}`);
    return res.data || [];
  },
};
