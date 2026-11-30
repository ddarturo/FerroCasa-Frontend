import { apiRequest } from './ApiClient.js';

/**
 * OrderModel - Gestión de pedidos contra /api/pedidos
 */
export const OrderModel = {
  async createOrder(payload) {
    const res = await apiRequest('/pedidos', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async getMyOrders() {
    const res = await apiRequest('/pedidos/mis-pedidos');
    return res.data || [];
  },

  async getAllOrders() {
    const res = await apiRequest('/pedidos');
    return res.data || [];
  },

  async updateStatus(orderId, estadoPedido) {
    const res = await apiRequest(`/pedidos/${encodeURIComponent(orderId)}/estado`, {
      method: 'PATCH',
      body: JSON.stringify({ estadoPedido }),
    });
    return res.data;
  },
};
