import { apiRequest } from './ApiClient.js';

const CITY_STORAGE_KEY = 'ferrocasa_city';
const STORE_STORAGE_KEY = 'ferrocasa_store';

const DEFAULT_STORES = [
  {
    codigo: 'SUC-UIO1',
    descripcion: 'Matriz Quito Norte',
    direccion: 'Av. Galo Plaza Lasso N54-210',
    telefono: '(02) 299-8800',
    horario: 'Lun-Sáb 08:00 - 19:00',
    ciudadCodigo: 'UIO',
    ciudad: 'Quito, Pichincha',
    tiempoEntregaHoras: 24,
  },
  {
    codigo: 'SUC-UIO2',
    descripcion: 'Sucursal Quito Sur',
    direccion: 'Av. Pedro Vicente Maldonado y Morán Valverde',
    telefono: '(02) 267-3310',
    horario: 'Lun-Sáb 08:00 - 18:00',
    ciudadCodigo: 'UIO',
    ciudad: 'Quito, Pichincha',
    tiempoEntregaHoras: 24,
  },
  {
    codigo: 'SUC-GYE1',
    descripcion: 'Sucursal Guayaquil Centro',
    direccion: 'Av. 9 de Octubre 1420 y Boyacá',
    telefono: '(04) 251-4490',
    horario: 'Lun-Sáb 08:30 - 18:30',
    ciudadCodigo: 'GYE',
    ciudad: 'Guayaquil, Guayas',
    tiempoEntregaHoras: 24,
  },
  {
    codigo: 'SUC-GYE2',
    descripcion: 'Guayaquil Vía a la Costa',
    direccion: 'Km 12.5 Vía a la Costa, C.C. Blue Coast',
    telefono: '(04) 287-9920',
    horario: 'Lun-Sáb 09:00 - 19:00',
    ciudadCodigo: 'GYE',
    ciudad: 'Guayaquil, Guayas',
    tiempoEntregaHoras: 24,
  },
  {
    codigo: 'SUC-CUE1',
    descripcion: 'Sucursal Cuenca España',
    direccion: 'Av. España y Huayna Cápac N3-45',
    telefono: '(07) 283-1100',
    horario: 'Lun-Sáb 08:00 - 18:00',
    ciudadCodigo: 'CUE',
    ciudad: 'Cuenca, Azuay',
    tiempoEntregaHoras: 48,
  },
  {
    codigo: 'SUC-AMB1',
    descripcion: 'Sucursal Ambato',
    direccion: 'Av. Cevallos y Espejo N12-88',
    telefono: '(03) 242-5500',
    horario: 'Lun-Sáb 08:30 - 18:00',
    ciudadCodigo: 'AMB',
    ciudad: 'Ambato, Tungurahua',
    tiempoEntregaHoras: 24,
  },
];

let cachedStores = [...DEFAULT_STORES];

const DEFAULT_CITIES = [
  { codigo: 'UIO', nombre: 'Quito, Pichincha', provinciaCodigo: 'PI', provincia: 'Pichincha', tiempoEntregaHoras: 24 },
  { codigo: 'GYE', nombre: 'Guayaquil, Guayas', provinciaCodigo: 'GU', provincia: 'Guayas', tiempoEntregaHoras: 24 },
  { codigo: 'CUE', nombre: 'Cuenca, Azuay', provinciaCodigo: 'AZ', provincia: 'Azuay', tiempoEntregaHoras: 48 },
  { codigo: 'AMB', nombre: 'Ambato, Tungurahua', provinciaCodigo: 'TU', provincia: 'Tungurahua', tiempoEntregaHoras: 24 },
];

let cachedCities = [...DEFAULT_CITIES];

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

/**
 * StoreModel - Persistencia y catálogo de tiendas/sucursales y ciudades activas
 */
export const StoreModel = {
  getDefaultStores() {
    return [...cachedStores];
  },

  getDefaultCities() {
    return [...cachedCities];
  },

  async fetchStores() {
    try {
      const res = await apiRequest('/sucursales');
      if (Array.isArray(res?.data) && res.data.length > 0) {
        cachedStores = res.data;
        return [...cachedStores];
      }
    } catch {
      // Fallback silencioso a sucursales predeterminadas si la API no está disponible aún
    }
    return [...cachedStores];
  },

  async fetchCities() {
    try {
      const res = await apiRequest('/ciudades');
      if (Array.isArray(res?.data) && res.data.length > 0) {
        cachedCities = res.data;
        return [...cachedCities];
      }
    } catch {
      // Fallback silencioso a ciudades predeterminadas si la API no está disponible aún
    }
    return [...cachedCities];
  },

  findStoreByCode(code, stores = cachedStores) {
    if (!code) return null;
    const target = String(code).trim().toUpperCase();
    return stores.find((s) => String(s.codigo).toUpperCase() === target) || null;
  },

  findStoreByCity(cityName, stores = cachedStores) {
    if (!cityName) return stores[0] || DEFAULT_STORES[0];
    const normalizedInput = normalizeText(cityName);
    const cityPrefix = normalizedInput.split(',')[0].trim();

    return (
      stores.find((s) => normalizeText(s.ciudad) === normalizedInput) ||
      stores.find((s) => {
        const sCity = normalizeText(s.ciudad);
        return sCity.includes(cityPrefix) || cityPrefix.includes(sCity.split(',')[0].trim());
      }) ||
      stores[0] ||
      DEFAULT_STORES[0]
    );
  },

  getSelectedCity() {
    return localStorage.getItem(CITY_STORAGE_KEY) || 'Quito, Pichincha';
  },

  getSelectedStore(stores = cachedStores) {
    try {
      const raw = localStorage.getItem(STORE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.codigo) {
          const fresh = this.findStoreByCode(parsed.codigo, stores);
          if (fresh) return fresh;
          if (parsed.descripcion && parsed.direccion) return parsed;
        }
      }
    } catch {
      // Ignorar JSON corrupto y resolver por ciudad
    }

    return this.findStoreByCity(this.getSelectedCity(), stores);
  },

  setSelectedStore({ codigo = null, city = null } = {}, stores = cachedStores) {
    let resolved = codigo ? this.findStoreByCode(codigo, stores) : null;
    if (!resolved && city) {
      resolved = this.findStoreByCity(city, stores);
    }
    if (!resolved) {
      resolved = stores[0] || DEFAULT_STORES[0];
    }

    const chosenCity = city && !codigo ? city : resolved.ciudad;
    localStorage.setItem(CITY_STORAGE_KEY, chosenCity);
    localStorage.setItem(STORE_STORAGE_KEY, JSON.stringify(resolved));
    window.dispatchEvent(new CustomEvent('storeUpdated', { detail: { store: resolved, city: chosenCity } }));
    return resolved;
  },
};
