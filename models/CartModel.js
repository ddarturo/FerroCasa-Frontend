const STORAGE_KEY = 'ferrocasa_cart_reto2';
const COUPON_KEY = 'ferrocasa_coupon_reto2';
const ORDER_KEY = 'ferrocasa_last_order_reto2';

/**
 * CartModel - Persistencia localStorage del carrito, cupones y cálculo de totales
 */
export const CartModel = {
  getItems() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  saveItems(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { items } }));
  },

  addItem(product, quantity = 1) {
    const qty = Math.max(1, parseInt(quantity, 10) || 1);
    const items = this.getItems();
    const productId = String(product.id || product.codigo);
    const existingIdx = items.findIndex((i) => String(i.id) === productId);

    let capped = false;
    if (existingIdx > -1) {
      let nextQty = items[existingIdx].quantity + qty;
      if (nextQty > product.stock) {
        nextQty = product.stock;
        capped = true;
      }
      items[existingIdx].quantity = nextQty;
      items[existingIdx].stock = product.stock;
      items[existingIdx].precio = Number(product.precio);
    } else {
      const initialQty = Math.min(qty, product.stock);
      if (qty > product.stock) capped = true;
      items.push({
        id: productId,
        nombre: product.nombre,
        precio: Number(product.precio),
        imagen: product.imagen,
        categoria: product.categoria || 'Ferretería',
        stock: product.stock,
        quantity: initialQty,
      });
    }

    this.saveItems(items);
    return { added: true, capped, maxStock: product.stock, nombre: product.nombre };
  },

  updateQuantity(productId, quantity) {
    const items = this.getItems();
    const idx = items.findIndex((i) => String(i.id) === String(productId));
    if (idx === -1) return;

    const parsed = parseInt(quantity, 10);
    if (parsed <= 0) {
      this.removeItem(productId);
      return;
    }

    const maxStock = items[idx].stock || 99;
    items[idx].quantity = Math.min(parsed, maxStock);
    this.saveItems(items);
  },

  removeItem(productId) {
    const items = this.getItems();
    const target = items.find((i) => String(i.id) === String(productId));
    const filtered = items.filter((i) => String(i.id) !== String(productId));
    this.saveItems(filtered);
    return target;
  },

  clearCart() {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(COUPON_KEY);
    window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { items: [] } }));
  },

  getTotalCount() {
    return this.getItems().reduce((sum, item) => sum + (item.quantity || 1), 0);
  },

  getAppliedCoupon() {
    try {
      const raw = localStorage.getItem(COUPON_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  applyCoupon(code) {
    const clean = (code || '').trim().toUpperCase();
    if (clean === 'FERRO10' || clean === 'DESCUENTO10') {
      const coupon = { code: clean, percentage: 0.1, valid: true, description: '10% de Descuento' };
      localStorage.setItem(COUPON_KEY, JSON.stringify(coupon));
      return { success: true, message: 'Cupón del 10% aplicado exitosamente.' };
    }
    if (clean === 'ENVIOGRATIS') {
      const coupon = { code: clean, percentage: 0.05, valid: true, description: '5% + Envío Gratis' };
      localStorage.setItem(COUPON_KEY, JSON.stringify(coupon));
      return { success: true, message: 'Cupón ENVIOGRATIS aplicado.' };
    }
    return { success: false, message: 'Cupón inválido o expirado. Prueba FERRO10.' };
  },

  removeCoupon() {
    localStorage.removeItem(COUPON_KEY);
  },

  getTotals(deliveryType = 'DOMICILIO') {
    const items = this.getItems();
    const subtotal = items.reduce((sum, item) => sum + item.precio * item.quantity, 0);
    const coupon = this.getAppliedCoupon();
    const discount = coupon && coupon.valid ? subtotal * coupon.percentage : 0;
    const taxable = Math.max(0, subtotal - discount);
    const iva = taxable * 0.15;
    const shipping =
      deliveryType === 'RETIRO_TIENDA' ||
      taxable >= 50 ||
      taxable === 0 ||
      coupon?.code === 'ENVIOGRATIS'
        ? 0
        : 5.0;
    const total = taxable + iva + shipping;

    return {
      subtotal: Number(subtotal.toFixed(2)),
      discount: Number(discount.toFixed(2)),
      iva: Number(iva.toFixed(2)),
      shipping: Number(shipping.toFixed(2)),
      total: Number(total.toFixed(2)),
      itemCount: this.getTotalCount(),
    };
  },

  saveLastOrder(order) {
    localStorage.setItem(ORDER_KEY, JSON.stringify(order));
  },

  getLastOrder() {
    try {
      const raw = localStorage.getItem(ORDER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
};
