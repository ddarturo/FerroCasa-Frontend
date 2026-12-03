import { CartModel } from '../models/CartModel.js';
import { AuthModel } from '../models/AuthModel.js';
import { CartView } from '../views/CartView.js';
import { LayoutView } from '../views/LayoutView.js';

/**
 * CartController - Controla interacción del carrito y verifica login antes del checkout
 */
document.addEventListener('DOMContentLoaded', () => {
  const clearBtn = document.getElementById('btnClearCart');
  const couponForm = document.getElementById('couponForm');
  const couponInput = document.getElementById('couponInput');
  const couponMessage = document.getElementById('couponMessage');
  const proceedBtn = document.getElementById('btnProceedCheckout');

  function refresh() {
    const items = CartModel.getItems();
    const totals = CartModel.getTotals();
    CartView.render(items, totals, AuthModel.isAuthenticated(), {
      onDecrease: (id) => {
        const current = CartModel.getItems().find((i) => String(i.id) === String(id));
        if (current) {
          const minQty = Number(current.ventaMinima || (current.permiteFraccion ? 0.25 : 1));
          const step = current.permiteFraccion ? (minQty < 1 ? minQty : 0.25) : 1;
          const next = Number((Number(current.quantity) - step).toFixed(4));
          if (next < minQty) {
            LayoutView.showToast(`La compra mínima es ${minQty} ${current.unmCodigo || 'UND'}.`, 'warning');
          } else {
            CartModel.updateQuantity(id, next);
          }
          refresh();
        }
      },
      onIncrease: (id) => {
        const current = CartModel.getItems().find((i) => String(i.id) === String(id));
        if (current) {
          const minQty = Number(current.ventaMinima || (current.permiteFraccion ? 0.25 : 1));
          const step = current.permiteFraccion ? (minQty < 1 ? minQty : 0.25) : 1;
          CartModel.updateQuantity(id, Number((Number(current.quantity) + step).toFixed(4)));
          refresh();
        }
      },
      onSetQuantity: (id, rawVal) => {
        const res = CartModel.updateQuantity(id, rawVal);
        if (res?.belowMin) {
          LayoutView.showToast(`La compra mínima para este producto es ${res.minQty}.`, 'warning');
        }
        refresh();
      },
      onRemove: (id) => {
        const removed = CartModel.removeItem(id);
        if (removed) LayoutView.showToast(`"${removed.nombre}" eliminado del carrito.`);
        refresh();
      },
    });
  }

  clearBtn?.addEventListener('click', () => {
    if (confirm('¿Deseas vaciar todos los artículos de tu carrito?')) {
      CartModel.clearCart();
      refresh();
      LayoutView.showToast('El carrito ha sido vaciado.');
    }
  });

  couponForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = CartModel.applyCoupon(couponInput.value);
    if (couponMessage) {
      couponMessage.style.display = 'block';
      couponMessage.className = `mt-2 small fw-bold ${res.success ? 'text-success' : 'text-danger'}`;
      couponMessage.textContent = res.message;
    }
    refresh();
  });

  // Requerimiento 5.3: Login obligatorio para comprar
  proceedBtn?.addEventListener('click', (e) => {
    if (!AuthModel.isAuthenticated()) {
      e.preventDefault();
      LayoutView.showToast('Debes iniciar sesión para confirmar tu pedido. Redirigiendo...', 'warning');
      setTimeout(() => {
        window.location.href = 'login.html?redirect=checkout.html';
      }, 900);
    }
  });

  window.addEventListener('authUpdated', refresh);

  const savedCoupon = CartModel.getAppliedCoupon();
  if (savedCoupon && couponInput) {
    couponInput.value = savedCoupon.code;
  }

  refresh();
});
