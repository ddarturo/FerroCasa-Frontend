import { apiRequest } from './ApiClient.js';

/**
 * ProductModel - Consumo CRUD y paginado de productos contra /api/productos
 */
export const ProductModel = {
  buildQuery(filters = {}) {
    const params = new URLSearchParams();
    if (filters.page !== undefined) params.append('page', filters.page);
    if (filters.limit !== undefined) params.append('limit', filters.limit);
    if (filters.categoria && filters.categoria !== 'all') params.append('categoria', filters.categoria);
    if (filters.q) params.append('q', filters.q);
    if (filters.maxPrice !== undefined) params.append('maxPrice', filters.maxPrice);
    if (filters.onlyStock !== undefined) params.append('onlyStock', String(filters.onlyStock));
    if (filters.sort) params.append('sort', filters.sort);
    return params.toString();
  },

  async getPaginated(filters = {}) {
    const qs = this.buildQuery({ page: 1, limit: 9, ...filters });
    const res = await apiRequest(`/productos${qs ? `?${qs}` : ''}`);
    return {
      data: res.data || [],
      pagination: res.pagination || {
        totalItems: (res.data || []).length,
        itemsPerPage: filters.limit || 9,
        currentPage: filters.page || 1,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  },

  async getAll(filters = {}) {
    const qs = this.buildQuery({ page: 1, limit: 100, ...filters });
    const res = await apiRequest(`/productos${qs ? `?${qs}` : ''}`);
    return res.data || [];
  },

  async getAllFull(filters = {}) {
    const first = await this.getPaginated({ page: 1, limit: 100, ...filters });
    const all = [...first.data];
    const totalPages = first.pagination?.totalPages || 1;
    for (let p = 2; p <= totalPages; p++) {
      const next = await this.getPaginated({ page: p, limit: 100, ...filters });
      all.push(...next.data);
    }
    return all;
  },

  async getById(id) {
    const res = await apiRequest(`/productos/${encodeURIComponent(id)}`);
    return res.data;
  },

  async create(productData) {
    const res = await apiRequest('/productos', {
      method: 'POST',
      body: JSON.stringify(productData),
    });
    return res.data;
  },

  async update(id, productData) {
    const res = await apiRequest(`/productos/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(productData),
    });
    return res.data;
  },

  async remove(id) {
    const res = await apiRequest(`/productos/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return res.data;
  },
};
