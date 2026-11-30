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
          CartModel.updateQuantity(id, current.quantity - 1);
          refresh();
        }
      },
      onIncrease: (id) => {
        const current = CartModel.getItems().find((i) => String(i.id) === String(id));
        if (current) {
          CartModel.updateQuantity(id, current.quantity + 1);
          refresh();
        }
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
